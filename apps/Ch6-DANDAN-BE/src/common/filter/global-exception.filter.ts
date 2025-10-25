import { BaseResponseDto, ErrorDetailDto } from "@common/dto";
import { APP_CONFIG_KEY, AppConfigType } from "@config/app.config";
import {
	ArgumentsHost,
	Catch,
	ExceptionFilter,
	HttpException,
	HttpStatus,
	Inject,
	Logger,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { QueryFailedError } from "typeorm";

// 에러 타입 상수
const ERROR_TYPES = {
	VALIDATION: "VALIDATION_ERROR",
	DATABASE: "DATABASE_ERROR",
	INVALID_TOKEN: "INVALID_TOKEN",
	EXPIRED_TOKEN: "EXPIRED_TOKEN",
	INTERNAL: "INTERNAL_SERVER_ERROR",
	UNKNOWN: "UNKNOWN_ERROR",
} as const;

/**
 * 글로벌 예외 필터
 * 모든 예외를 캐치하고 표준화된 에러 응답(Envelope)을 반환합니다.
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
	private readonly isProduction: boolean;

	constructor(
		@Inject(WINSTON_MODULE_NEST_PROVIDER)
		private readonly logger: Logger,
		private readonly configService: ConfigService,
	) {
		this.isProduction =
			this.configService.get<AppConfigType>(APP_CONFIG_KEY).nodeEnv ===
			"production";
	}

	catch(exception: unknown, host: ArgumentsHost): void {
		const ctx = host.switchToHttp();
		const response = ctx.getResponse();
		const request = ctx.getRequest();

		const status = this.resolveHttpStatus(exception);
		const body = this.buildErrorEnvelope(exception, request, status);

		// 에러 로깅
		this.logError(exception, request, status, body);

		response.status(status).json(body);
	}

	/**
	 * 예외 → HTTP 상태 코드 해석
	 */
	private resolveHttpStatus(exception: unknown): number {
		if (exception instanceof HttpException) return exception.getStatus();
		if (exception instanceof QueryFailedError) return HttpStatus.BAD_REQUEST;
		if (
			exception instanceof Error &&
			(exception.name === "JsonWebTokenError" ||
				exception.name === "TokenExpiredError")
		)
			return HttpStatus.UNAUTHORIZED;
		return HttpStatus.INTERNAL_SERVER_ERROR;
	}

	/**
	 * BaseResponseDto 형태의 에러 Envelope 생성
	 */
	private buildErrorEnvelope(
		exception: unknown,
		request: any,
		status: number,
	): BaseResponseDto<unknown> {
		const timestamp = new Date().toISOString();
		const path = request?.originalUrl ?? request?.url ?? "";
		// @todo: x-request-id의 의미 찾아보기
		const requestId = request?.headers?.["x-request-id"] as string | undefined;

		const code = this.extractErrorCode(exception, status);
		const message = this.extractErrorMessage(exception);
		const errors = this.createErrorDetails(exception, status);

		return {
			success: false,
			code,
			message,
			data: undefined,
			errors,
			meta: {
				timestamp,
				path,
				...(requestId && { requestId }),
			},
		};
	}

	/**
	 * 예외에서 에러 코드 추출
	 */
	private extractErrorCode(exception: unknown, status: number): string {
		if (exception instanceof HttpException) {
			const res = exception.getResponse();
			if (
				typeof res === "object" &&
				res !== null &&
				"code" in res &&
				typeof res.code === "string"
			) {
				return res.code;
			}
		}
		return this.mapHttpStatusToCode(status);
	}

	/**
	 * 예외에서 메시지 추출
	 */
	private extractErrorMessage(exception: unknown): string {
		if (exception instanceof HttpException) {
			const res = exception.getResponse();
			return this.extractMessage(res);
		}

		if (exception instanceof QueryFailedError) {
			return this.isProduction
				? "데이터베이스 쿼리 실행 중 오류가 발생했습니다."
				: `데이터베이스 쿼리 오류: ${exception.message}`;
		}

		if (exception instanceof Error) {
			if (exception.name === "JsonWebTokenError")
				return "유효하지 않은 토큰입니다.";
			if (exception.name === "TokenExpiredError")
				return "토큰이 만료되었습니다.";
			return this.isProduction
				? "서버 내부 오류가 발생했습니다."
				: exception.message;
		}

		return "알 수 없는 오류가 발생했습니다.";
	}

	/**
	 * 에러 상세 정보 배열 생성
	 */
	private createErrorDetails(
		exception: unknown,
		status: number,
	): ErrorDetailDto[] {
		// HttpException - ValidationPipe 에러 포함
		if (exception instanceof HttpException) {
			const res = exception.getResponse();
			const message = this.extractMessage(res);

			// class-validator 배열 메시지 처리
			if (
				typeof res === "object" &&
				res !== null &&
				"message" in res &&
				Array.isArray(res.message)
			) {
				return res.message.map((m: string) =>
					this.buildErrorDetail(status, ERROR_TYPES.VALIDATION, m),
				);
			}

			return [this.buildErrorDetail(status, exception.name, message)];
		}

		// QueryFailedError
		if (exception instanceof QueryFailedError) {
			const message = this.isProduction
				? "데이터베이스 쿼리 실행 중 오류가 발생했습니다."
				: exception.message;
			return [this.buildErrorDetail(status, ERROR_TYPES.DATABASE, message)];
		}

		// JWT 에러
		if (exception instanceof Error && exception.name === "JsonWebTokenError") {
			return [
				this.buildErrorDetail(
					status,
					ERROR_TYPES.INVALID_TOKEN,
					"유효하지 않은 토큰입니다.",
				),
			];
		}

		if (exception instanceof Error && exception.name === "TokenExpiredError") {
			return [
				this.buildErrorDetail(
					status,
					ERROR_TYPES.EXPIRED_TOKEN,
					"토큰이 만료되었습니다.",
				),
			];
		}

		// 일반 Error
		if (exception instanceof Error) {
			const message = this.isProduction
				? "서버 내부 오류가 발생했습니다."
				: exception.message;
			return [this.buildErrorDetail(status, ERROR_TYPES.INTERNAL, message)];
		}

		// Unknown
		return [
			this.buildErrorDetail(
				status,
				ERROR_TYPES.UNKNOWN,
				"알 수 없는 오류가 발생했습니다.",
			),
		];
	}

	/**
	 * 단일 ErrorDetailDto 생성 헬퍼
	 */
	private buildErrorDetail(
		statusCode: number,
		error: string,
		message: string,
	): ErrorDetailDto {
		return {
			statusCode,
			error,
			message,
		};
	}

	/**
	 * 예외 응답에서 메시지를 추출
	 */
	private extractMessage(exceptionResponse: any): string {
		if (typeof exceptionResponse === "string") return exceptionResponse;
		if (typeof exceptionResponse === "object" && exceptionResponse) {
			if (Array.isArray(exceptionResponse.message))
				return exceptionResponse.message.join(", ");
			if (exceptionResponse.message) return exceptionResponse.message;
			if (exceptionResponse.error) return exceptionResponse.error;
		}
		return "요청 처리 중 오류가 발생했습니다.";
	}

	/**
	 * 에러 로깅
	 */
	private logError(
		exception: unknown,
		request: any,
		status: number,
		body: BaseResponseDto<unknown>,
	): void {
		const { method, url, ip, headers } = request;
		const userAgent = headers?.["user-agent"] || "";

		const logContext = {
			method,
			url,
			ip,
			userAgent,
			statusCode: status,
			timestamp: body.meta?.timestamp,
			code: body.code,
			requestId: (body.meta as any)?.requestId,
		};

		// 스택 트레이스는 개발 환경에서만 로깅
		const stack =
			exception instanceof Error && !this.isProduction
				? exception.stack
				: undefined;

		if (status >= 500) {
			// 서버 에러는 error 레벨로 로깅
			this.logger.error(
				`${method} ${url} - ${status} - ${body.message}`,
				stack || JSON.stringify(logContext),
				JSON.stringify(logContext),
			);
		} else if (status >= 400) {
			// 클라이언트 에러는 warn 레벨로 로깅
			this.logger.warn(
				`${method} ${url} - ${status} - ${body.message}`,
				JSON.stringify(logContext),
			);
		}
	}

	private mapHttpStatusToCode(status: number): string {
		switch (status) {
			case 400:
				return "BAD_REQUEST";
			case 401:
				return "UNAUTHORIZED";
			case 403:
				return "FORBIDDEN";
			case 404:
				return "NOT_FOUND";
			case 409:
				return "CONFLICT";
			case 422:
				return "UNPROCESSABLE_ENTITY";
			case 429:
				return "TOO_MANY_REQUESTS";
			case 500:
				return "INTERNAL_ERROR";
			case 503:
				return "SERVICE_UNAVAILABLE";
			default:
				return `HTTP_${status}`;
		}
	}
}

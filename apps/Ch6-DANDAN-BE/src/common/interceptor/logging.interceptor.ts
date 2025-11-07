import {
	CallHandler,
	ExecutionContext,
	Inject,
	Injectable,
	NestInterceptor,
	Optional,
} from "@nestjs/common";
import { WINSTON_MODULE_PROVIDER } from "nest-winston";
import { Observable } from "rxjs";
import { tap } from "rxjs/operators";
import { Logger } from "winston";
import { MetricsService } from "../service/metrics.service";

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
	constructor(
		@Inject(WINSTON_MODULE_PROVIDER) private readonly logger: Logger,
		@Optional() private readonly metricsService?: MetricsService,
	) {}

	intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
		const request = context.switchToHttp().getRequest();
		const response = context.switchToHttp().getResponse();
		const { method, url, ip, headers } = request;
		const userAgent = headers["user-agent"] || "";
		const startTime = Date.now();

		// Docker healthcheck 로그/메트릭 필터링 (로그 노이즈 방지)
		if (url.includes("/health/docker")) {
			return next.handle();
		}

		// Logger 존재 확인
		if (!this.logger) {
			console.warn("Winston logger not available, using console.log");
			console.log(`HTTP Request: ${method} ${url}`);
		} else {
			// 요청 로깅
			this.logger.info("HTTP 요청 시작", {
				method,
				url,
				ip,
				userAgent,
				timestamp: new Date().toISOString(),
				requestId:
					request.id ||
					`${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
			});
		}

		return next.handle().pipe(
			tap({
				next: (_data) => {
					const endTime = Date.now();
					const duration = endTime - startTime;
					const { statusCode } = response;

					// 메트릭 수집
					if (this.metricsService) {
						this.metricsService.recordRequest({
							method,
							path: url,
							statusCode,
							duration,
							timestamp: new Date(),
							userAgent,
							ip,
						});
					}

					// 응답 로깅 (성공한 요청은 debug 레벨로)
					const logData = {
						method,
						url,
						ip,
						userAgent,
						statusCode,
						duration,
						timestamp: new Date().toISOString(),
						requestId:
							request.id ||
							`${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
					};

					if (this.logger) {
						if (statusCode < 400) {
							this.logger.debug("HTTP 요청 완료", logData);
						} else {
							this.logger.info("HTTP 요청 완료", logData);
						}
					} else {
						console.log(`HTTP Response: ${statusCode} ${duration}ms`);
					}
				},
				error: (error) => {
					const endTime = Date.now();
					const duration = endTime - startTime;
					const { statusCode } = response;

					// 메트릭 수집
					if (this.metricsService) {
						this.metricsService.recordRequest({
							method,
							path: url,
							statusCode: statusCode || 500,
							duration,
							timestamp: new Date(),
							userAgent,
							ip,
						});
					}

					// 에러 로깅
					if (this.logger) {
						this.logger.error("HTTP 요청 에러", {
							method,
							url,
							ip,
							userAgent,
							statusCode: statusCode || 500,
							duration,
							error: error.message,
							stack: error.stack,
							timestamp: new Date().toISOString(),
							requestId:
								request.id ||
								`${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
						});
					} else {
						console.error(`HTTP Error: ${error.message}`);
					}
				},
			}),
		);
	}
}

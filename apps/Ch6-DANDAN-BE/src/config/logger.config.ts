import * as fs from "node:fs";
import * as path from "node:path";
import { envSchemaValues } from "@config/app.config";
import { registerAs } from "@nestjs/config";
import {
	utilities as nestWinstonModuleUtilities,
	WinstonModuleOptions,
} from "nest-winston";
import * as winston from "winston";

export interface LoggerConfig {
	level: string;
	format: winston.Logform.Format;
	transports: winston.transport[];
	exceptionHandlers?: winston.transport[];
	rejectionHandlers?: winston.transport[];
	exitOnError: boolean;
	defaultMeta?: Record<string, any>;
}

export const LOGGER_CONFIG_KEY = Symbol("logger");

export default registerAs(LOGGER_CONFIG_KEY, (): WinstonModuleOptions => {
	const nodeEnv = process.env.NODE_ENV || envSchemaValues.NODE_ENV.development;
	const logLevel =
		process.env.LOG_LEVEL ||
		(nodeEnv === envSchemaValues.NODE_ENV.development
			? envSchemaValues.LOG_LEVEL.debug
			: envSchemaValues.LOG_LEVEL.info);
	const logDir = process.env.LOG_DIR || "logs";
	const serviceName = process.env.SERVICE_NAME || "dandan-backend";

	// 환경별 구분
	const isDevelopment = nodeEnv === envSchemaValues.NODE_ENV.development;
	const isProduction = nodeEnv === envSchemaValues.NODE_ENV.production;
	const logPath = path.resolve(logDir);

	// 로그 디렉토리 생성 보장
	if (!fs.existsSync(logPath)) {
		fs.mkdirSync(logPath, { recursive: true });
	}

	// 공통 메타데이터
	const defaultMeta = {
		service: serviceName,
		environment: nodeEnv,
		version: process.env.npm_package_version || "1.0.0",
	};

	// 기본 포맷 (JSON)
	const baseFormat = winston.format.combine(
		winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss.SSS" }),
		winston.format.errors({ stack: true }),
		winston.format.json(),
	);

	// 개발환경용 콘솔 포맷
	const consoleFormat = winston.format.combine(
		winston.format.timestamp({ format: "HH:mm:ss.SSS" }),
		winston.format.ms(),
		nestWinstonModuleUtilities.format.nestLike(serviceName, {
			colors: true,
			prettyPrint: true,
		}),
	);

	// Circular reference 안전 처리 함수
	const safeStringify = (obj: any): string => {
		const seen = new WeakSet();
		return JSON.stringify(obj, (_key, value) => {
			// 함수는 제외
			if (typeof value === "function") {
				return undefined;
			}
			// circular reference 체크
			if (typeof value === "object" && value !== null) {
				if (seen.has(value)) {
					return "[Circular]";
				}
				seen.add(value);
			}
			// HTTP 요청/응답 객체 필터링
			if (
				value &&
				typeof value === "object" &&
				(value.constructor?.name === "IncomingMessage" ||
					value.constructor?.name === "ClientRequest" ||
					value.constructor?.name === "ServerResponse" ||
					value.constructor?.name === "Socket")
			) {
				return `[${value.constructor.name}]`;
			}
			return value;
		});
	};

	// 운영환경용 구조화된 콘솔 포맷
	const structuredConsoleFormat = winston.format.combine(
		winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss.SSS" }),
		winston.format.colorize({ all: true }),
		winston.format.printf(
			({ timestamp, level, message, context, requestId, ...meta }) => {
				const contextStr = context ? `[${context}]` : "[Application]";
				const requestIdStr = requestId ? `[${requestId}]` : "";
				const metaStr =
					Object.keys(meta).length > 0 ? ` ${safeStringify(meta)}` : "";
				return `${timestamp} ${contextStr}${requestIdStr} ${level}: ${message}${metaStr}`;
			},
		),
	);

	// HTTP 로그 필터링 포맷
	const httpFormat = winston.format.combine(
		winston.format((info) => {
			return info.context === "HTTP" ||
				info.method ||
				info.url ||
				info.userAgent
				? info
				: false;
		})(),
		baseFormat,
	);

	// Custom format for security-related logs
	const securityFormat = winston.format.combine(
		winston.format.timestamp(),
		winston.format.printf(({ timestamp, level, message, context, ...meta }) => {
			const logEntry: any = {
				timestamp,
				level,
				context: context || "Application",
				message,
				...meta,
			};
			// Security event indicators
			// todo: 실제로 타입이 있는지 확인 필요
			if (
				meta.type &&
				["SECURITY_EVENT", "AUTH_FAILURE", "RATE_LIMIT_EXCEEDED"].includes(
					meta.type as string,
				)
			) {
				logEntry.security = true;
			}

			return safeStringify(logEntry);
		}),
	);

	// Custom format for performance monitoring
	const performanceFormat = winston.format.combine(
		winston.format.timestamp(),
		winston.format.printf(({ timestamp, level, message, context, ...meta }) => {
			const logEntry: any = {
				timestamp,
				level,
				context: context || "Application",
				message,
				...meta,
			};

			// Performance event indicators
			// todo: 실제로 타입이 있는지 확인 필요
			if (
				meta.type &&
				["SLOW_REQUEST", "HIGH_MEMORY", "PERFORMANCE_METRIC"].includes(
					meta.type as string,
				)
			) {
				logEntry.performance = true;
			}

			return safeStringify(logEntry);
		}),
	);

	const transports: winston.transport[] = [];

	// 콘솔 트랜스포트
	if (isDevelopment) {
		transports.push(
			new winston.transports.Console({
				level: logLevel,
				format: consoleFormat,
			}),
		);
	} else {
		transports.push(
			new winston.transports.Console({
				level: "info", // 운영환경에서는 info 이상만 콘솔 출력
				format: structuredConsoleFormat,
			}),
		);
	}

	// 파일 트랜스포트 (개발환경 제외)
	if (!isDevelopment) {
		// 일반 애플리케이션 로그
		transports.push(
			new winston.transports.File({
				filename: path.join(logPath, "app.log"),
				level: logLevel,
				format: baseFormat,
				maxsize: 10 * 1024 * 1024, // 10MB
				maxFiles: 5,
				tailable: true,
			}),
		);

		// 에러 로그
		transports.push(
			new winston.transports.File({
				filename: path.join(logPath, "error.log"),
				level: "error",
				format: baseFormat,
				maxsize: 10 * 1024 * 1024, // 10MB
				maxFiles: 10,
				tailable: true,
			}),
		);

		// HTTP 요청 로그
		transports.push(
			new winston.transports.File({
				filename: path.join(logPath, "http.log"),
				level: "debug",
				format: httpFormat,
				maxsize: 50 * 1024 * 1024, // 50MB
				maxFiles: 7,
				tailable: true,
			}),
		);

		// 보안 로그
		transports.push(
			new winston.transports.File({
				filename: path.join(logPath, "security.log"),
				level: "warn",
				format: securityFormat,
				maxsize: 20 * 1024 * 1024, // 20MB
				maxFiles: 10,
				tailable: true,
			}),
		);

		// 성능 로그
		transports.push(
			new winston.transports.File({
				filename: path.join(logPath, "performance.log"),
				level: "debug",
				format: performanceFormat,
				maxsize: 10 * 1024 * 1024, // 10MB
				maxFiles: 5,
				tailable: true,
			}),
		);

		// 통합 로그 (운영 모니터링용)
		if (isProduction) {
			transports.push(
				new winston.transports.File({
					filename: path.join(logPath, "combined.log"),
					format: baseFormat,
					maxsize: 20 * 1024 * 1024, // 20MB
					maxFiles: 10,
					tailable: true,
				}),
			);
		}
	}

	const config: WinstonModuleOptions = {
		level: logLevel,
		format: baseFormat,
		defaultMeta,
		transports,
		exitOnError: false,
	};

	// 운영환경에서만 예외 및 거부 핸들러 추가
	if (isProduction) {
		config.exceptionHandlers = [
			new winston.transports.File({
				filename: path.join(logPath, "exceptions.log"),
				format: baseFormat,
				maxsize: 10 * 1024 * 1024, // 10MB
				maxFiles: 5,
			}),
		];

		config.rejectionHandlers = [
			new winston.transports.File({
				filename: path.join(logPath, "rejections.log"),
				format: baseFormat,
				maxsize: 10 * 1024 * 1024, // 10MB
				maxFiles: 5,
			}),
		];
	}

	return config;
});

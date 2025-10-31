import { registerAs } from "@nestjs/config";
import Joi from "joi";

export type NODE_ENV = "development" | "production" | "test" | "staging";
export type LOG_LEVEL = "debug" | "info" | "warn" | "error";

export interface EnvSchemaValues {
	HOST: Record<string, string>;
	NODE_ENV: Record<NODE_ENV, NODE_ENV>;
	LOG_LEVEL: Record<LOG_LEVEL, LOG_LEVEL>;
}
export const envSchemaValues: EnvSchemaValues = {
	HOST: {
		development: "localhost",
		test: "localhost",
	},
	NODE_ENV: {
		development: "development",
		production: "production",
		test: "test",
		staging: "staging",
	},
	LOG_LEVEL: {
		debug: "debug",
		info: "info",
		warn: "warn",
		error: "error",
	},
};

export const APP_CONFIG_KEY = Symbol("app");

export type AppConfigType = {
	nodeEnv: NODE_ENV;
	port: number;
	apiPrefix: string;
	appUrl: string;
	corsOrigins: string[];
	logLevel: string;
	logFilePath: string;
	rateLimitMax: number;
	requestSizeLimit: string;
	host: string; // 서버 바인딩 호스트
	firebase: {
		projectId: string;
		apiKey: string;
		authDomain: string;
		storageBucket: string;
		messagingSenderId: string;
		appId: string;
	};
};

export const DEFAULT_APP_ENV = {
	NODE_ENV: "development" as const,
	PORT: 3000,
	API_PREFIX: "api/v1",
	APP_URL: "http://localhost:3000",
	CORS_ORIGINS: "http://localhost:3000", // 쉼표 구분 문자열
	LOG_LEVEL: "info",
	LOG_FILE_PATH: "logs/app.log",
	RATE_LIMIT_MAX: 100,
	REQUEST_SIZE_LIMIT: "50mb",
	HOST: "0.0.0.0",
} as const;

export const appEnvValidationSchema = Joi.object({
	NODE_ENV: Joi.string()
		.valid("development", "production", "test", "staging")
		.default(DEFAULT_APP_ENV.NODE_ENV),
	PORT: Joi.number().port().default(DEFAULT_APP_ENV.PORT),
	API_PREFIX: Joi.string().default(DEFAULT_APP_ENV.API_PREFIX),
	APP_URL: Joi.string().uri().default(DEFAULT_APP_ENV.APP_URL),
	CORS_ORIGINS: Joi.string().default(DEFAULT_APP_ENV.CORS_ORIGINS),
	LOG_LEVEL: Joi.string()
		.valid("error", "warn", "info", "http", "verbose", "debug", "silly")
		.default(DEFAULT_APP_ENV.LOG_LEVEL),
	LOG_FILE_PATH: Joi.string().default(DEFAULT_APP_ENV.LOG_FILE_PATH),
	RATE_LIMIT_MAX: Joi.number()
		.integer()
		.min(1)
		.default(DEFAULT_APP_ENV.RATE_LIMIT_MAX),
	REQUEST_SIZE_LIMIT: Joi.string()
		.pattern(/^[0-9]+(kb|mb|gb)$/i)
		.message("REQUEST_SIZE_LIMIT must be like '50mb', '500kb', '1gb'")
		.default(DEFAULT_APP_ENV.REQUEST_SIZE_LIMIT),
	HOST: Joi.string().default(DEFAULT_APP_ENV.HOST),
	// Firebase (운영에서만 필수)
	FIREBASE_PROJECT_ID: Joi.string().allow(""),
	FIREBASE_API_KEY: Joi.string().allow(""),
	FIREBASE_AUTH_DOMAIN: Joi.string().allow(""),
	FIREBASE_STORAGE_BUCKET: Joi.string().allow(""),
	FIREBASE_MESSAGING_SENDER_ID: Joi.string().allow(""),
	FIREBASE_APP_ID: Joi.string().allow(""),
});

export default registerAs(APP_CONFIG_KEY, (): AppConfigType => {
	const corsOrigins = (process.env.CORS_ORIGINS ?? DEFAULT_APP_ENV.CORS_ORIGINS)
		.split(",")
		.map((s) => s.trim())
		.filter(Boolean);

	console.debug(`registerAs -- corsOrigins: ${corsOrigins} \n\n`);
	console.debug(`registerAs -- corsOrigins: ${process.env.CORS_ORIGINS}`);

	return {
		nodeEnv: (process.env.NODE_ENV as NODE_ENV) ?? DEFAULT_APP_ENV.NODE_ENV,
		port: process.env.PORT ? Number(process.env.PORT) : DEFAULT_APP_ENV.PORT,
		apiPrefix: process.env.API_PREFIX ?? DEFAULT_APP_ENV.API_PREFIX,
		appUrl: process.env.APP_URL ?? DEFAULT_APP_ENV.APP_URL,
		corsOrigins,
		logLevel: process.env.LOG_LEVEL ?? DEFAULT_APP_ENV.LOG_LEVEL,
		logFilePath: process.env.LOG_FILE_PATH ?? DEFAULT_APP_ENV.LOG_FILE_PATH,
		rateLimitMax: process.env.RATE_LIMIT_MAX
			? Number(process.env.RATE_LIMIT_MAX)
			: DEFAULT_APP_ENV.RATE_LIMIT_MAX,
		requestSizeLimit:
			process.env.REQUEST_SIZE_LIMIT ?? DEFAULT_APP_ENV.REQUEST_SIZE_LIMIT,
		host: process.env.HOST ?? DEFAULT_APP_ENV.HOST,
		firebase: {
			projectId: process.env.FIREBASE_PROJECT_ID ?? "",
			apiKey: process.env.FIREBASE_API_KEY ?? "",
			authDomain: process.env.FIREBASE_AUTH_DOMAIN ?? "",
			storageBucket: process.env.FIREBASE_STORAGE_BUCKET ?? "",
			messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID ?? "",
			appId: process.env.FIREBASE_APP_ID ?? "",
		},
	};
});

import { registerAs } from "@nestjs/config";
import Joi from "joi";

export const REDIS_CONFIG_KEY = Symbol("redis");

export interface RedisConfigType {
	host: string;
	port: number;
	password: string;
	ttl: number; // milliseconds
	database?: number;
}

export const DEFAULT_REDIS_ENV = {
	REDIS_HOST: "localhost",
	REDIS_PORT: 6379,
	REDIS_PASSWORD: "",
	REDIS_TTL: 300_000, // 5분
	REDIS_DB: 0,
} as const;

export const redisEnvValidationSchema = Joi.object({
	REDIS_HOST: Joi.string().hostname().default(DEFAULT_REDIS_ENV.REDIS_HOST),
	REDIS_PORT: Joi.number().port().default(DEFAULT_REDIS_ENV.REDIS_PORT),
	REDIS_PASSWORD: Joi.string()
		.allow("")
		.default(DEFAULT_REDIS_ENV.REDIS_PASSWORD),
	REDIS_TTL: Joi.number()
		.integer()
		.min(1000)
		.default(DEFAULT_REDIS_ENV.REDIS_TTL),
	REDIS_DB: Joi.number().integer().min(0).default(DEFAULT_REDIS_ENV.REDIS_DB),
});

export default registerAs(REDIS_CONFIG_KEY, (): RedisConfigType => {
	return {
		host: process.env.REDIS_HOST ?? DEFAULT_REDIS_ENV.REDIS_HOST,
		port: process.env.REDIS_PORT
			? Number(process.env.REDIS_PORT)
			: DEFAULT_REDIS_ENV.REDIS_PORT,
		password: process.env.REDIS_PASSWORD ?? DEFAULT_REDIS_ENV.REDIS_PASSWORD,
		ttl: process.env.REDIS_TTL
			? Number(process.env.REDIS_TTL)
			: DEFAULT_REDIS_ENV.REDIS_TTL,
		database: process.env.REDIS_DB
			? Number(process.env.REDIS_DB)
			: DEFAULT_REDIS_ENV.REDIS_DB,
	};
});

import { RefreshToken } from "@auth/entity/refresh-token.entity";
import { registerAs } from "@nestjs/config";
import { TypeOrmModuleOptions } from "@nestjs/typeorm";
import { User } from "@user/entity/user.entity";
import Joi from "joi";

export const DATABASE_CONFIG_KEY = Symbol("database");
export const DEFAULT_DB_ENV = {
	DB_HOST: "localhost",
	DB_PORT: 5432,
	DB_DATABASE: "dandan_be",
	DB_USERNAME: "user",
	DB_PASSWORD: "dandan_user",
	DB_SYNCHRONIZE: true,
	DB_LOGGING: true,
	DB_SSL: false,
	DB_POOL_MAX: 10,
	DB_POOL_MIN: 1,
	DB_POOL_IDLE_TIMEOUT: 30000,
	DB_POOL_ACQUIRE_TIMEOUT: 60000,
} as const;

export const databaseEnvValidationSchema = Joi.object({
	DB_HOST: Joi.alternatives()
		.try(
			Joi.string().hostname(),
			Joi.string().ip({ version: ["ipv4", "ipv6"] }),
		)
		// biome-ignore lint/suspicious/noThenProperty: <joi는 유효>
		.when("NODE_ENV", { is: "production", then: Joi.required() }),
	DB_PORT: Joi.number().port(),
	DB_DATABASE: Joi.string(),
	DB_USERNAME: Joi.string(),
	DB_PASSWORD: Joi.string(),
	DB_SYNCHRONIZE: Joi.boolean(),
	DB_LOGGING: Joi.boolean(),
	DB_SSL: Joi.boolean(),
	DB_POOL_MAX: Joi.number().integer().min(1),
	DB_POOL_MIN: Joi.number().integer().min(0),
	DB_POOL_IDLE_TIMEOUT: Joi.number().integer().min(1000),
	DB_POOL_ACQUIRE_TIMEOUT: Joi.number().integer().min(1000),
});

const toBool = (v: string | undefined, def: boolean) =>
	v != null ? v === "true" : def;

export default registerAs(DATABASE_CONFIG_KEY, (): TypeOrmModuleOptions => {
	return {
		type: "postgres",
		host: process.env.DB_HOST ?? DEFAULT_DB_ENV.DB_HOST,
		port: process.env.DB_PORT
			? Number(process.env.DB_PORT)
			: DEFAULT_DB_ENV.DB_PORT,
		database: process.env.DB_DATABASE ?? DEFAULT_DB_ENV.DB_DATABASE,
		username: process.env.DB_USERNAME ?? DEFAULT_DB_ENV.DB_USERNAME,
		password: process.env.DB_PASSWORD ?? DEFAULT_DB_ENV.DB_PASSWORD,
		synchronize: toBool(
			process.env.DB_SYNCHRONIZE,
			DEFAULT_DB_ENV.DB_SYNCHRONIZE,
		),
		logging: toBool(process.env.DB_LOGGING, DEFAULT_DB_ENV.DB_LOGGING),
		ssl: toBool(process.env.DB_SSL, DEFAULT_DB_ENV.DB_SSL)
			? { rejectUnauthorized: false }
			: false,
		extra: {
			max: process.env.DB_POOL_MAX
				? Number(process.env.DB_POOL_MAX)
				: DEFAULT_DB_ENV.DB_POOL_MAX,
			min: process.env.DB_POOL_MIN
				? Number(process.env.DB_POOL_MIN)
				: DEFAULT_DB_ENV.DB_POOL_MIN,
			idleTimeoutMillis: process.env.DB_POOL_IDLE_TIMEOUT
				? Number(process.env.DB_POOL_IDLE_TIMEOUT)
				: DEFAULT_DB_ENV.DB_POOL_IDLE_TIMEOUT,
			acquireTimeoutMillis: process.env.DB_POOL_ACQUIRE_TIMEOUT
				? Number(process.env.DB_POOL_ACQUIRE_TIMEOUT)
				: DEFAULT_DB_ENV.DB_POOL_ACQUIRE_TIMEOUT,
		},
		autoLoadEntities: true,
		// entities: [User, RefreshToken],
		// todo: migrations 추가하기
	};
});

import { join } from "node:path";
import { config } from "dotenv";
import { DataSource } from "typeorm";

// .env 파일 로드 (프로젝트 루트 기준)
const envPath = join(
	process.cwd(),
	`.env.${process.env.NODE_ENV || "development"}`,
);
config({ path: envPath });

/**
 * TypeORM CLI용 DataSource 설정
 * Migration 생성 및 실행을 위한 별도 설정 파일
 *
 * 사용법:
 * - npm run migration:generate -- --name=CreateInitialSchema
 * - npm run migration:run
 * - npm run migration:revert
 */
export const AppDataSource = new DataSource({
	type: "postgres",
	host: process.env.DB_HOST || "localhost",
	port: Number(process.env.DB_PORT) || 5432,
	database: process.env.DB_DATABASE || "pohang-forerail",
	username: process.env.DB_USERNAME || "dev-user",
	password: process.env.DB_PASSWORD || "dev-password",
	// Entity 파일 경로 (컴파일된 JS 파일)
	entities: [
		join(process.cwd(), "apps/Ch6-DANDAN-BE/src/**/*.entity{.ts,.js}"),
	],
	// Migration 파일 경로
	migrations: [
		join(
			process.cwd(),
			"apps/Ch6-DANDAN-BE/src/database/migrations/*{.ts,.js}",
		),
	],
	// Migration 실행 시 로깅
	logging: process.env.DB_LOGGING === "true",
	// SSL 설정
	ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
	// 커넥션 풀 설정
	extra: {
		max: Number(process.env.DB_POOL_MAX) || 10,
		min: Number(process.env.DB_POOL_MIN) || 1,
		idleTimeoutMillis: Number(process.env.DB_POOL_IDLE_TIMEOUT) || 30000,
		acquireTimeoutMillis: Number(process.env.DB_POOL_ACQUIRE_TIMEOUT) || 60000,
	},
	// IMPORTANT: Migration 사용 시 synchronize는 반드시 false
	synchronize: false,
});

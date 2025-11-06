import { join } from "node:path";
import { RefreshToken } from "@auth/entity/refresh-token.entity";
import { ConquestPeriod } from "@conquest/entity/conquest-period.entity";
import { PeriodUserMap } from "@conquest/entity/period-user-map.entity";
import { RankSnapshot } from "@conquest/entity/rank-snapshot.entity";
import { Team } from "@conquest/entity/team.entity";
import { UserPeriodStatus } from "@conquest/entity/user-period-status.entity";
import { ZoneConquestStatus } from "@conquest/entity/zone-conquest-status.entity";
import { ZoneTeamScore } from "@conquest/entity/zone-team-score.entity";
// Entity imports - 상대 경로 사용 (TypeORM CLI 호환)
import { User } from "@user/entity/user.entity";
import { DailyZoneCheck } from "@walk/entity/daily-zone-check.entity";
import { WalkCompletion } from "@walk/entity/walk-completion.entity";
import { Zone } from "@zone/entity/zone.entity";
import { config } from "dotenv";
import { DataSource } from "typeorm";
import { ScoreAcquisition } from "@/score/entity/score-acquisition.entity";

// .env 파일 로드 (프로젝트 루트 기준)
const envPath = join(
	process.cwd(),
	process.env.NODE_ENV === "production"
		? ".env"
		: `.env.${process.env.NODE_ENV || "development"}`,
);
config({ path: envPath });

/**
 * TypeORM CLI용 DataSource 설정
 * Migration 생성 및 실행을 위한 별도 설정 파일
 *
 * 사용법:
 * - pnpm migration:generate apps/Ch6-DANDAN-BE/src/database/migrations/MigrationName
 * - pnpm migration:run:dev
 * - pnpm migration:revert:dev
 *
 * ⚠️ IMPORTANT: Entity는 직접 import 방식 사용
 * - glob 패턴 방식은 TypeORM CLI에서 제대로 작동하지 않음
 * - 새로운 Entity 추가 시 반드시 여기에 import 추가 필요!
 */
export const AppDataSource = new DataSource({
	type: "postgres",
	host: process.env.DB_HOST || "localhost",
	port: Number(process.env.DB_PORT) || 5432,
	database: process.env.DB_DATABASE || "pohang-forerail",
	username: process.env.DB_USERNAME || "dev-user",
	password: process.env.DB_PASSWORD || "dev-password",

	// Entity 직접 import (glob 패턴 대신)
	entities: [
		User,
		RefreshToken,
		ConquestPeriod,
		Team,
		UserPeriodStatus,
		Zone,
		WalkCompletion,
		ScoreAcquisition,
		ZoneTeamScore,
		ZoneConquestStatus,
		DailyZoneCheck,
		PeriodUserMap,
		RankSnapshot,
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

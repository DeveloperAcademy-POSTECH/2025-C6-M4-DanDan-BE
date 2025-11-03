import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1762138837212 implements MigrationInterface {
	name = "InitialSchema1762138837212";

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`CREATE TABLE "user" ("createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleteAt" TIMESTAMP WITH TIME ZONE, "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "isGuest" boolean NOT NULL DEFAULT true, "name" character varying(100) NOT NULL, "profileUrl" character varying(255), "profileImageKey" character varying(255), "totalVictoryCount" integer NOT NULL DEFAULT '0', "totalScore" integer NOT NULL DEFAULT '0', CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY ("id")); COMMENT ON COLUMN "user"."totalVictoryCount" IS '총 승리 횟수'; COMMENT ON COLUMN "user"."totalScore" IS '누적 총점'`,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_065d4d8f3b5adb4a08841eae3c" ON "user" ("name") `,
		);
		await queryRunner.query(
			`CREATE TABLE "refresh_token" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "jti" character varying(255) NOT NULL, "hash" character varying(500) NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "revoked" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_e532a5fe469da358494917ce2bf" UNIQUE ("jti"), CONSTRAINT "PK_b575dd3c21fb0831013c909e7fe" PRIMARY KEY ("id"))`,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_8e913e288156c133999341156a" ON "refresh_token" ("userId") `,
		);
		await queryRunner.query(
			`CREATE UNIQUE INDEX "IDX_e532a5fe469da358494917ce2b" ON "refresh_token" ("jti") `,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_c03a9271901099da2a840b0312" ON "refresh_token" ("expiresAt") `,
		);
		await queryRunner.query(
			`CREATE TABLE "team" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "teamName" character varying(50) NOT NULL, "teamColor" character varying(20) NOT NULL, "description" character varying(255), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_0393bee845ac489bc68c1358fd8" UNIQUE ("teamName"), CONSTRAINT "PK_f57d8293406df4af348402e4b74" PRIMARY KEY ("id")); COMMENT ON COLUMN "team"."teamName" IS 'white, blue 등'; COMMENT ON COLUMN "team"."teamColor" IS 'HEX 색상 코드'`,
		);
		await queryRunner.query(
			`CREATE UNIQUE INDEX "IDX_0393bee845ac489bc68c1358fd" ON "team" ("teamName") `,
		);
		await queryRunner.query(
			`CREATE TYPE "public"."conquest_period_status_enum" AS ENUM('active', 'completed')`,
		);
		await queryRunner.query(
			`CREATE TABLE "conquest_period" ("createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleteAt" TIMESTAMP WITH TIME ZONE, "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "weekIndex" integer NOT NULL, "startDate" TIMESTAMP WITH TIME ZONE NOT NULL, "endDate" TIMESTAMP WITH TIME ZONE NOT NULL, "status" "public"."conquest_period_status_enum" NOT NULL DEFAULT 'active', "winningTeamId" uuid, CONSTRAINT "PK_878afdafc02a7fe17395058c4c4" PRIMARY KEY ("id")); COMMENT ON COLUMN "conquest_period"."weekIndex" IS '주차 번호 (1, 2, 3...)'; COMMENT ON COLUMN "conquest_period"."endDate" IS 'start_date + 7일'; COMMENT ON COLUMN "conquest_period"."status" IS 'active, completed'; COMMENT ON COLUMN "conquest_period"."winningTeamId" IS 'FK to team'`,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_034dae94aa3f9265d08893d2ea" ON "conquest_period" ("weekIndex") `,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_4982100503e30121b99f01cb6c" ON "conquest_period" ("status") `,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_6280e816087d40753d16c9b700" ON "conquest_period" ("startDate", "endDate") `,
		);
		await queryRunner.query(
			`CREATE TABLE "period_user_map" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "periodId" uuid NOT NULL, "userId" uuid NOT NULL, "mapImageUrl" character varying(255) NOT NULL, "mapImageKey" character varying(255) NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_d271fc63f806834f65001bc9dcd" PRIMARY KEY ("id")); COMMENT ON COLUMN "period_user_map"."periodId" IS 'FK to conquest_period'; COMMENT ON COLUMN "period_user_map"."userId" IS 'FK to user'; COMMENT ON COLUMN "period_user_map"."mapImageUrl" IS 'S3 지도 이미지 URL'; COMMENT ON COLUMN "period_user_map"."mapImageKey" IS 'S3 객체 키'`,
		);
		await queryRunner.query(
			`CREATE UNIQUE INDEX "IDX_1379aa11ee6fd444c449723e37" ON "period_user_map" ("periodId", "userId") `,
		);
		await queryRunner.query(
			`CREATE TABLE "rank_snapshot" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "periodId" uuid NOT NULL, "userId" uuid NOT NULL, "teamId" uuid NOT NULL, "finalScore" integer NOT NULL, "rankInTeam" integer NOT NULL, "rankOverall" integer NOT NULL, "zonesConquered" integer NOT NULL DEFAULT '0', "isTopContributor" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_c20194f5c5d057e14f6e66a96dc" PRIMARY KEY ("id")); COMMENT ON COLUMN "rank_snapshot"."periodId" IS 'FK to conquest_period'; COMMENT ON COLUMN "rank_snapshot"."userId" IS 'FK to user'; COMMENT ON COLUMN "rank_snapshot"."teamId" IS 'FK to team'; COMMENT ON COLUMN "rank_snapshot"."finalScore" IS '최종 점수'; COMMENT ON COLUMN "rank_snapshot"."rankInTeam" IS '팀 내 최종 순위'; COMMENT ON COLUMN "rank_snapshot"."rankOverall" IS '전체 최종 순위'; COMMENT ON COLUMN "rank_snapshot"."zonesConquered" IS '소속 팀이 점령한 구역 수'; COMMENT ON COLUMN "rank_snapshot"."isTopContributor" IS '상위 15명 기여자 여부'`,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_2bb5fa3fb98f9745769e39fe8d" ON "rank_snapshot" ("periodId", "teamId", "rankInTeam") `,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_a147a8c25286b1d25ac50cf1ff" ON "rank_snapshot" ("periodId", "rankOverall") `,
		);
		await queryRunner.query(
			`CREATE UNIQUE INDEX "IDX_3bf2ba70bbe8683ecaae86bfba" ON "rank_snapshot" ("periodId", "userId") `,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_143ed4193f46334277f342f1d2" ON "rank_snapshot" ("userId") `,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_8a520293c8986718be25c4a8aa" ON "rank_snapshot" ("periodId") `,
		);
		await queryRunner.query(
			`CREATE TABLE "user_period_status" ("createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleteAt" TIMESTAMP WITH TIME ZONE, "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "periodId" uuid NOT NULL, "teamId" uuid NOT NULL, "totalScore" integer NOT NULL DEFAULT '0', "rankInTeam" integer, "rankOverall" integer, CONSTRAINT "PK_7323910e1dce239cf8bb40d0edb" PRIMARY KEY ("id")); COMMENT ON COLUMN "user_period_status"."userId" IS 'FK to user'; COMMENT ON COLUMN "user_period_status"."periodId" IS 'FK to conquest_period'; COMMENT ON COLUMN "user_period_status"."teamId" IS 'FK to team'; COMMENT ON COLUMN "user_period_status"."totalScore" IS '주간 총점'; COMMENT ON COLUMN "user_period_status"."rankInTeam" IS '팀 내 순위 (집계 후 업데이트)'; COMMENT ON COLUMN "user_period_status"."rankOverall" IS '전체 순위 (집계 후 업데이트)'`,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_3d0d30623363e4d38e8f0c3d7a" ON "user_period_status" ("periodId", "totalScore") `,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_c31f3a10c03c5d9694b6c79cd3" ON "user_period_status" ("periodId", "teamId", "totalScore") `,
		);
		await queryRunner.query(
			`CREATE UNIQUE INDEX "IDX_94d99568221d7c858be5979d5a" ON "user_period_status" ("userId", "periodId") `,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_9c160efa14a22ba83f94b0acaa" ON "user_period_status" ("periodId") `,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_5ab456c721281e3524d1119678" ON "user_period_status" ("userId") `,
		);
		await queryRunner.query(
			`CREATE TABLE "zone" ("startLatitude" numeric(9,6), "startLongitude" numeric(10,6), "endLatitude" numeric(9,6), "endLongitude" numeric(10,6), "id" SERIAL NOT NULL, "zoneName" character varying(100) NOT NULL, "zoneOrder" integer NOT NULL, "distanceKm" numeric(6,3), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_bd3989e5a3c3fb5ed546dfaf832" PRIMARY KEY ("id")); COMMENT ON COLUMN "zone"."id" IS '1~15'; COMMENT ON COLUMN "zone"."zoneName" IS '구역명'; COMMENT ON COLUMN "zone"."zoneOrder" IS '표시 순서'; COMMENT ON COLUMN "zone"."distanceKm" IS '구간 거리 (km)'`,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_b0d15462f0a21deca0c608dc39" ON "zone" ("zoneOrder") `,
		);
		await queryRunner.query(
			`CREATE TABLE "zone_conquest_status" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "periodId" uuid NOT NULL, "zoneId" integer NOT NULL, "leadingTeamId" uuid, "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_9f8836d9e61b5dcc71ffb8157ca" PRIMARY KEY ("id")); COMMENT ON COLUMN "zone_conquest_status"."periodId" IS 'FK to conquest_period'; COMMENT ON COLUMN "zone_conquest_status"."zoneId" IS 'FK to zone'; COMMENT ON COLUMN "zone_conquest_status"."leadingTeamId" IS 'null이면 경합 중 또는 아직 점수 없음'`,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_54dcded443695989c9c10cd09d" ON "zone_conquest_status" ("leadingTeamId") `,
		);
		await queryRunner.query(
			`CREATE UNIQUE INDEX "IDX_968442bc8a98c72d58b3143d92" ON "zone_conquest_status" ("periodId", "zoneId") `,
		);
		await queryRunner.query(
			`CREATE TABLE "zone_team_score" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "periodId" uuid NOT NULL, "zoneId" integer NOT NULL, "teamId" uuid NOT NULL, "totalScore" integer NOT NULL DEFAULT '0', "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_84e96a742a122b54c816bce980e" PRIMARY KEY ("id")); COMMENT ON COLUMN "zone_team_score"."periodId" IS 'FK to conquest_period'; COMMENT ON COLUMN "zone_team_score"."zoneId" IS 'FK to zone'; COMMENT ON COLUMN "zone_team_score"."teamId" IS 'FK to team'; COMMENT ON COLUMN "zone_team_score"."totalScore" IS '해당 구역에서 팀 총점'`,
		);
		await queryRunner.query(
			`CREATE INDEX "idx_zone_team_lookup" ON "zone_team_score" ("zoneId", "periodId", "teamId") `,
		);
		await queryRunner.query(
			`CREATE INDEX "idx_zone_conquest" ON "zone_team_score" ("periodId", "zoneId", "totalScore") `,
		);
		await queryRunner.query(
			`CREATE UNIQUE INDEX "idx_zone_team_unique" ON "zone_team_score" ("periodId", "zoneId", "teamId") `,
		);
		await queryRunner.query(
			`CREATE TABLE "daily_zone_check" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "zoneId" integer NOT NULL, "checkDate" date NOT NULL, "isCompleted" boolean NOT NULL DEFAULT false, "isScoreAcquired" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_7559d5235058ba6a159884503d3" PRIMARY KEY ("id")); COMMENT ON COLUMN "daily_zone_check"."userId" IS 'FK to user'; COMMENT ON COLUMN "daily_zone_check"."zoneId" IS 'FK to zone'; COMMENT ON COLUMN "daily_zone_check"."checkDate" IS '체크 날짜'`,
		);
		await queryRunner.query(
			`CREATE INDEX "idx_user_zone_daily" ON "daily_zone_check" ("userId", "zoneId", "checkDate") `,
		);
		await queryRunner.query(
			`CREATE INDEX "idx_user_daily" ON "daily_zone_check" ("userId", "checkDate") `,
		);
		await queryRunner.query(
			`CREATE UNIQUE INDEX "idx_daily_zone_unique" ON "daily_zone_check" ("userId", "zoneId", "checkDate") `,
		);
		await queryRunner.query(
			`CREATE TABLE "walk_completion" ("startLatitude" numeric(9,6), "startLongitude" numeric(10,6), "endLatitude" numeric(9,6), "endLongitude" numeric(10,6), "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "periodId" uuid NOT NULL, "zoneId" integer NOT NULL, "completedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "completionDate" date NOT NULL, CONSTRAINT "PK_00b3bfbd35cbb594d282fdd8bc3" PRIMARY KEY ("id")); COMMENT ON COLUMN "walk_completion"."userId" IS 'FK to user'; COMMENT ON COLUMN "walk_completion"."periodId" IS 'FK to conquest_period'; COMMENT ON COLUMN "walk_completion"."zoneId" IS 'FK to zone'; COMMENT ON COLUMN "walk_completion"."completionDate" IS '완료 날짜 (YYYY-MM-DD)'`,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_1b590cfaef5c63252e7eda4cdc" ON "walk_completion" ("completionDate") `,
		);
		await queryRunner.query(
			`CREATE INDEX "idx_zone_completion" ON "walk_completion" ("periodId", "zoneId", "completionDate") `,
		);
		await queryRunner.query(
			`CREATE INDEX "idx_daily_walk" ON "walk_completion" ("userId", "periodId", "zoneId", "completionDate") `,
		);
		await queryRunner.query(
			`CREATE UNIQUE INDEX "IDX_f3758d706c8e48b2e1b5d99f3a" ON "walk_completion" ("userId", "zoneId", "completionDate") `,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_df13ce27f18c2d5cf9085a61ab" ON "walk_completion" ("userId") `,
		);
		await queryRunner.query(
			`CREATE TABLE "score_acquisition" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "periodId" uuid NOT NULL, "zoneId" integer NOT NULL, "walkCompletionId" uuid NOT NULL, "points" integer NOT NULL DEFAULT '1', "acquiredAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_7c54ddefb142805e1e141786157" PRIMARY KEY ("id")); COMMENT ON COLUMN "score_acquisition"."userId" IS 'FK to user'; COMMENT ON COLUMN "score_acquisition"."periodId" IS 'FK to conquest_period'; COMMENT ON COLUMN "score_acquisition"."zoneId" IS 'FK to zone'; COMMENT ON COLUMN "score_acquisition"."walkCompletionId" IS 'FK to walk_completion'; COMMENT ON COLUMN "score_acquisition"."points" IS '획득 점수'`,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_3984130c2ad0e84aebeed25dfe" ON "score_acquisition" ("acquiredAt") `,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_7f98dc40c2db987c31721e3900" ON "score_acquisition" ("periodId", "zoneId") `,
		);
		await queryRunner.query(
			`CREATE UNIQUE INDEX "IDX_581a1c352a1ea4c366ce3117c1" ON "score_acquisition" ("walkCompletionId") `,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_f23972eb2d7abb833d19cb0de5" ON "score_acquisition" ("periodId") `,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_63a2dc2a984fd641c9bd958a59" ON "score_acquisition" ("userId") `,
		);
		await queryRunner.query(
			`ALTER TABLE "refresh_token" ADD CONSTRAINT "FK_8e913e288156c133999341156ad" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "conquest_period" ADD CONSTRAINT "FK_239abdb35213814495c936aef09" FOREIGN KEY ("winningTeamId") REFERENCES "team"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "period_user_map" ADD CONSTRAINT "FK_bb28db7e545f7a49ea0d9103997" FOREIGN KEY ("periodId") REFERENCES "conquest_period"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "period_user_map" ADD CONSTRAINT "FK_690cddf6415308b9a455ddb8792" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "rank_snapshot" ADD CONSTRAINT "FK_8a520293c8986718be25c4a8aa1" FOREIGN KEY ("periodId") REFERENCES "conquest_period"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "rank_snapshot" ADD CONSTRAINT "FK_143ed4193f46334277f342f1d2b" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "rank_snapshot" ADD CONSTRAINT "FK_6b972456f513574ca1587f704d4" FOREIGN KEY ("teamId") REFERENCES "team"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "user_period_status" ADD CONSTRAINT "FK_5ab456c721281e3524d11196789" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "user_period_status" ADD CONSTRAINT "FK_9c160efa14a22ba83f94b0acaa3" FOREIGN KEY ("periodId") REFERENCES "conquest_period"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "user_period_status" ADD CONSTRAINT "FK_7be04a9f9696a545ea884ecdb9a" FOREIGN KEY ("teamId") REFERENCES "team"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "zone_conquest_status" ADD CONSTRAINT "FK_1799b797fa8d0657965969cd7a9" FOREIGN KEY ("periodId") REFERENCES "conquest_period"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "zone_conquest_status" ADD CONSTRAINT "FK_c9de8f74be465e6b8760bfdd773" FOREIGN KEY ("zoneId") REFERENCES "zone"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "zone_conquest_status" ADD CONSTRAINT "FK_54dcded443695989c9c10cd09d4" FOREIGN KEY ("leadingTeamId") REFERENCES "team"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "zone_team_score" ADD CONSTRAINT "FK_00ed03afe9b04abebb1ee8c23cf" FOREIGN KEY ("periodId") REFERENCES "conquest_period"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "zone_team_score" ADD CONSTRAINT "FK_cda0f4ef9f783e426f9d121ed13" FOREIGN KEY ("zoneId") REFERENCES "zone"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "zone_team_score" ADD CONSTRAINT "FK_b2c7285efed3dd685435463051a" FOREIGN KEY ("teamId") REFERENCES "team"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "daily_zone_check" ADD CONSTRAINT "FK_21106475c9c876a5fcc7fd6dfb4" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "walk_completion" ADD CONSTRAINT "FK_df13ce27f18c2d5cf9085a61ab6" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "walk_completion" ADD CONSTRAINT "FK_e3a8204b198614666c9866d9b60" FOREIGN KEY ("periodId") REFERENCES "conquest_period"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "score_acquisition" ADD CONSTRAINT "FK_63a2dc2a984fd641c9bd958a591" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "score_acquisition" ADD CONSTRAINT "FK_f23972eb2d7abb833d19cb0de56" FOREIGN KEY ("periodId") REFERENCES "conquest_period"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "score_acquisition" ADD CONSTRAINT "FK_581a1c352a1ea4c366ce3117c14" FOREIGN KEY ("walkCompletionId") REFERENCES "walk_completion"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(`DROP TABLE "user"`);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_065d4d8f3b5adb4a08841eae3c"`,
		);
		await queryRunner.query(`DROP TABLE "refresh_token"`);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_8e913e288156c133999341156a"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_e532a5fe469da358494917ce2b"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_c03a9271901099da2a840b0312"`,
		);
		await queryRunner.query(`DROP TABLE "team"`);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_0393bee845ac489bc68c1358fd"`,
		);
		await queryRunner.query(`DROP TYPE "public"."conquest_period_status_enum"`);
		await queryRunner.query(`DROP TABLE "conquest_period"`);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_034dae94aa3f9265d08893d2ea"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_4982100503e30121b99f01cb6c"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_6280e816087d40753d16c9b700"`,
		);
		await queryRunner.query(`DROP TABLE "period_user_map"`);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_1379aa11ee6fd444c449723e37"`,
		);
		await queryRunner.query(`DROP TABLE "rank_snapshot"`);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_2bb5fa3fb98f9745769e39fe8d"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_a147a8c25286b1d25ac50cf1ff"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_3bf2ba70bbe8683ecaae86bfba"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_143ed4193f46334277f342f1d2"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_8a520293c8986718be25c4a8aa"`,
		);
		await queryRunner.query(`DROP TABLE "user_period_status"`);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_3d0d30623363e4d38e8f0c3d7a"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_c31f3a10c03c5d9694b6c79cd3"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_94d99568221d7c858be5979d5a"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_9c160efa14a22ba83f94b0acaa"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_5ab456c721281e3524d1119678"`,
		);
		await queryRunner.query(`DROP TABLE "zone"`);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_b0d15462f0a21deca0c608dc39"`,
		);
		await queryRunner.query(`DROP TABLE "zone_conquest_status"`);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_54dcded443695989c9c10cd09d"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_968442bc8a98c72d58b3143d92"`,
		);
		await queryRunner.query(`DROP TABLE "zone_team_score"`);
		await queryRunner.query(`DROP INDEX "public"."idx_zone_team_lookup"`);
		await queryRunner.query(`DROP INDEX "public"."idx_zone_conquest"`);
		await queryRunner.query(`DROP INDEX "public"."idx_zone_team_unique"`);
		await queryRunner.query(`DROP TABLE "daily_zone_check"`);
		await queryRunner.query(`DROP INDEX "public"."idx_user_zone_daily"`);
		await queryRunner.query(`DROP INDEX "public"."idx_user_daily"`);
		await queryRunner.query(`DROP INDEX "public"."idx_daily_zone_unique"`);
		await queryRunner.query(`DROP TABLE "walk_completion"`);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_1b590cfaef5c63252e7eda4cdc"`,
		);
		await queryRunner.query(`DROP INDEX "public"."idx_zone_completion"`);
		await queryRunner.query(`DROP INDEX "public"."idx_daily_walk"`);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_f3758d706c8e48b2e1b5d99f3a"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_df13ce27f18c2d5cf9085a61ab"`,
		);
		await queryRunner.query(`DROP TABLE "score_acquisition"`);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_3984130c2ad0e84aebeed25dfe"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_7f98dc40c2db987c31721e3900"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_581a1c352a1ea4c366ce3117c1"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_f23972eb2d7abb833d19cb0de5"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_63a2dc2a984fd641c9bd958a59"`,
		);
		await queryRunner.query(
			`ALTER TABLE "refresh_token" DROP CONSTRAINT "FK_8e913e288156c133999341156ad"`,
		);
		await queryRunner.query(
			`ALTER TABLE "conquest_period" DROP CONSTRAINT "FK_239abdb35213814495c936aef09"`,
		);
		await queryRunner.query(
			`ALTER TABLE "period_user_map" DROP CONSTRAINT "FK_bb28db7e545f7a49ea0d9103997"`,
		);
		await queryRunner.query(
			`ALTER TABLE "period_user_map" DROP CONSTRAINT "FK_690cddf6415308b9a455ddb8792"`,
		);
		await queryRunner.query(
			`ALTER TABLE "rank_snapshot" DROP CONSTRAINT "FK_8a520293c8986718be25c4a8aa1"`,
		);
		await queryRunner.query(
			`ALTER TABLE "rank_snapshot" DROP CONSTRAINT "FK_143ed4193f46334277f342f1d2b"`,
		);
		await queryRunner.query(
			`ALTER TABLE "rank_snapshot" DROP CONSTRAINT "FK_6b972456f513574ca1587f704d4"`,
		);
		await queryRunner.query(
			`ALTER TABLE "user_period_status" DROP CONSTRAINT "FK_5ab456c721281e3524d11196789"`,
		);
		await queryRunner.query(
			`ALTER TABLE "user_period_status" DROP CONSTRAINT "FK_9c160efa14a22ba83f94b0acaa3"`,
		);
		await queryRunner.query(
			`ALTER TABLE "user_period_status" DROP CONSTRAINT "FK_7be04a9f9696a545ea884ecdb9a"`,
		);
		await queryRunner.query(
			`ALTER TABLE "zone_conquest_status" DROP CONSTRAINT "FK_1799b797fa8d0657965969cd7a9"`,
		);
		await queryRunner.query(
			`ALTER TABLE "zone_conquest_status" DROP CONSTRAINT "FK_c9de8f74be465e6b8760bfdd773"`,
		);
		await queryRunner.query(
			`ALTER TABLE "zone_conquest_status" DROP CONSTRAINT "FK_54dcded443695989c9c10cd09d4"`,
		);
		await queryRunner.query(
			`ALTER TABLE "zone_team_score" DROP CONSTRAINT "FK_00ed03afe9b04abebb1ee8c23cf"`,
		);
		await queryRunner.query(
			`ALTER TABLE "zone_team_score" DROP CONSTRAINT "FK_cda0f4ef9f783e426f9d121ed13"`,
		);
		await queryRunner.query(
			`ALTER TABLE "zone_team_score" DROP CONSTRAINT "FK_b2c7285efed3dd685435463051a"`,
		);
		await queryRunner.query(
			`ALTER TABLE "daily_zone_check" DROP CONSTRAINT "FK_21106475c9c876a5fcc7fd6dfb4"`,
		);
		await queryRunner.query(
			`ALTER TABLE "walk_completion" DROP CONSTRAINT "FK_df13ce27f18c2d5cf9085a61ab6"`,
		);
		await queryRunner.query(
			`ALTER TABLE "walk_completion" DROP CONSTRAINT "FK_e3a8204b198614666c9866d9b60"`,
		);
		await queryRunner.query(
			`ALTER TABLE "score_acquisition" DROP CONSTRAINT "FK_63a2dc2a984fd641c9bd958a591"`,
		);
		await queryRunner.query(
			`ALTER TABLE "score_acquisition" DROP CONSTRAINT "FK_f23972eb2d7abb833d19cb0de56"`,
		);
		await queryRunner.query(
			`ALTER TABLE "score_acquisition" DROP CONSTRAINT "FK_581a1c352a1ea4c366ce3117c14"`,
		);
	}
}

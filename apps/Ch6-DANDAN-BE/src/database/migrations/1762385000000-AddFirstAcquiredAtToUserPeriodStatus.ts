import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFirstAcquiredAtToUserPeriodStatus1762385000000
	implements MigrationInterface
{
	name = "AddFirstAcquiredAtToUserPeriodStatus1762385000000";

	public async up(queryRunner: QueryRunner): Promise<void> {
		// 1. user_period_status 테이블에 first_acquired_at 컬럼 추가
		await queryRunner.query(
			`ALTER TABLE "user_period_status" ADD COLUMN "firstAcquiredAt" TIMESTAMP WITH TIME ZONE`,
		);

		// 2. 기존 데이터에 대해 score_acquisition에서 최초 점수 획득 시간 역산
		await queryRunner.query(
			`UPDATE "user_period_status" ups
       SET "firstAcquiredAt" = (
         SELECT MIN(sa."acquiredAt")
         FROM "score_acquisition" sa
         WHERE sa."userId" = ups."userId"
           AND sa."periodId" = ups."periodId"
       )
       WHERE EXISTS (
         SELECT 1
         FROM "score_acquisition" sa
         WHERE sa."userId" = ups."userId"
           AND sa."periodId" = ups."periodId"
       )`,
		);

		// 3. 인덱스 추가 (정렬 성능 향상)
		await queryRunner.query(
			`CREATE INDEX "IDX_user_period_status_ranking" ON "user_period_status" ("periodId", "totalScore" DESC, "firstAcquiredAt" ASC, "createdAt" ASC)`,
		);

		// 4. 팀 랭킹용 인덱스 추가
		await queryRunner.query(
			`CREATE INDEX "IDX_user_period_status_team_ranking" ON "user_period_status" ("periodId", "teamId", "totalScore" DESC, "firstAcquiredAt" ASC, "createdAt" ASC)`,
		);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		// 인덱스 제거
		await queryRunner.query(
			`DROP INDEX IF EXISTS "IDX_user_period_status_team_ranking"`,
		);
		await queryRunner.query(
			`DROP INDEX IF EXISTS "IDX_user_period_status_ranking"`,
		);

		// 컬럼 제거
		await queryRunner.query(
			`ALTER TABLE "user_period_status" DROP COLUMN "firstAcquiredAt"`,
		);
	}
}

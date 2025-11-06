import { MigrationInterface, QueryRunner } from "typeorm";

export class removeZoneOrder1762455476191 implements MigrationInterface {
	name = "removeZoneOrder1762455476191";

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`DROP INDEX "public"."IDX_user_period_status_ranking"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_user_period_status_team_ranking"`,
		);
		await queryRunner.query(
			`DROP INDEX "public"."IDX_b0d15462f0a21deca0c608dc39"`,
		);
		await queryRunner.query(`ALTER TABLE "zone" DROP COLUMN "zoneOrder"`);
		await queryRunner.query(
			`COMMENT ON COLUMN "user_period_status"."firstAcquiredAt" IS '최초 점수 획득 시간'`,
		);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`CREATE INDEX "IDX_user_period_status_ranking" ON "user_period_status" ("createdAt", "periodId", "totalScore", "firstAcquiredAt") `,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_user_period_status_team_ranking" ON "user_period_status" ("createdAt", "periodId", "teamId", "totalScore", "firstAcquiredAt") `,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_b0d15462f0a21deca0c608dc39" ON "zone" ("zoneOrder") `,
		);
		await queryRunner.query(
			`ALTER TABLE "zone" ADD "zoneOrder" integer NOT NULL`,
		);
		await queryRunner.query(
			`COMMENT ON COLUMN "user_period_status"."firstAcquiredAt" IS NULL`,
		);
	}
}

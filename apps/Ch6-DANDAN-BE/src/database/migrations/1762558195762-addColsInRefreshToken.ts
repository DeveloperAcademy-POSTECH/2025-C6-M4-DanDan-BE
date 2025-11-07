import { MigrationInterface, QueryRunner } from "typeorm";

export class addColsInRefreshToken1762558195762 implements MigrationInterface {
	name = "addColsInRefreshToken1762558195762";

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`ALTER TABLE "refresh_token" ADD "access" character varying(500)`,
		);
		await queryRunner.query(
			`ALTER TABLE "refresh_token" ADD "refresh" character varying(500)`,
		);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(`ALTER TABLE "refresh_token" DROP COLUMN "access"`);
		await queryRunner.query(
			`ALTER TABLE "refresh_token" DROP COLUMN "refresh"`,
		);
	}
}

import { MigrationInterface, QueryRunner } from "typeorm";

export class removeDescInTeam1762276264237 implements MigrationInterface {
	name = "removeDescInTeam1762276264237";

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(`ALTER TABLE "team" DROP COLUMN "description"`);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`ALTER TABLE "team" ADD "description" character varying(255)`,
		);
	}
}

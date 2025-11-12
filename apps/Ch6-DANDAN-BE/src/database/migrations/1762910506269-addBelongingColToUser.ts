import { MigrationInterface, QueryRunner } from "typeorm";

export class addBelongingColToUser1762910506269 implements MigrationInterface {
	name = "addBelongingColToUser1762910506269";

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`ALTER TABLE "user" ADD "belonging" character varying(255)`,
		);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "belonging"`);
	}
}

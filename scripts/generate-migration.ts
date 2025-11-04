#!/usr/bin/env ts-node
/**
 * Migration 생성 스크립트
 *
 * Entity 변경사항을 감지하여 자동으로 migration 파일을 생성합니다.
 * TypeORM CLI의 hang 문제를 해결하기 위한 커스텀 스크립트입니다.
 *
 * 사용법:
 *   pnpm migration:gen MigrationName
 *
 * 예시:
 *   pnpm migration:gen AddUserEmailField
 *   pnpm migration:gen CreatePostTable
 */

import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { AppDataSource } from "../apps/Ch6-DANDAN-BE/src/config/typeorm-cli.config";

// ANSI 색상 코드
const colors = {
	reset: "\x1b[0m",
	bright: "\x1b[1m",
	green: "\x1b[32m",
	yellow: "\x1b[33m",
	red: "\x1b[31m",
	cyan: "\x1b[36m",
	gray: "\x1b[90m",
};

function log(message: string, color = colors.reset) {
	console.log(`${color}${message}${colors.reset}`);
}

function error(message: string) {
	log(`✗ ${message}`, colors.red);
}

function success(message: string) {
	log(`✓ ${message}`, colors.green);
}

function info(message: string) {
	log(`ℹ ${message}`, colors.cyan);
}

function warning(message: string) {
	log(`⚠ ${message}`, colors.yellow);
}

async function generateMigration() {
	const args = process.argv.slice(2);
	const migrationName = args[0];

	if (!migrationName) {
		error("Migration 이름을 입력해주세요!");
		console.log("");
		info("사용법: pnpm migration:gen <MigrationName>");
		console.log("");
		log("예시:", colors.gray);
		log("  pnpm migration:gen AddUserEmailField", colors.gray);
		log("  pnpm migration:gen CreatePostTable", colors.gray);
		process.exit(1);
	}

	// Migration 이름 검증 (영문자, 숫자만 허용)
	if (!/^[A-Za-z0-9]+$/.test(migrationName)) {
		error("Migration 이름은 영문자와 숫자만 사용할 수 있습니다!");
		console.log("");
		log("예시: AddUserEmailField, CreatePostTable", colors.gray);
		process.exit(1);
	}

	try {
		log("");
		info("DataSource 초기화 중...");
		await AppDataSource.initialize();
		success("DataSource 초기화 완료");

		log("");
		info("Entity 변경사항 감지 중...");
		const sqlInMemory = await AppDataSource.driver.createSchemaBuilder().log();

		if (sqlInMemory.upQueries.length === 0) {
			log("");
			warning("변경사항이 없습니다!");
			console.log("");
			log("Entity와 데이터베이스 스키마가 동일합니다.", colors.gray);
			log("Entity를 수정한 후 다시 시도해주세요.", colors.gray);
			await AppDataSource.destroy();
			process.exit(0);
		}

		success(`${sqlInMemory.upQueries.length}개의 변경사항 발견`);

		// Migration 파일 생성
		const timestamp = Date.now();
		const fileName = `${timestamp}-${migrationName}.ts`;
		const filePath = join(
			process.cwd(),
			"apps/Ch6-DANDAN-BE/src/database/migrations",
			fileName,
		);

		// SQL 쿼리를 이스케이프 처리
		const escapeQuery = (query: string) =>
			query.replace(/`/g, "\\`").replace(/\$/g, "\\$");

		const fileContent = `import { MigrationInterface, QueryRunner } from "typeorm";

export class ${migrationName}${timestamp} implements MigrationInterface {
    name = '${migrationName}${timestamp}'

    public async up(queryRunner: QueryRunner): Promise<void> {
${sqlInMemory.upQueries.map((q) => `        await queryRunner.query(\`${escapeQuery(q.query)}\`);`).join("\n")}
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
${sqlInMemory.downQueries.map((q) => `        await queryRunner.query(\`${escapeQuery(q.query)}\`);`).join("\n")}
    }
}
`;

		await writeFile(filePath, fileContent, "utf-8");

		log("");
		success("Migration 파일 생성 완료!");
		console.log("");
		log(`📄 파일: ${colors.cyan}${fileName}${colors.reset}`);
		log(
			`📁 경로: ${colors.gray}apps/Ch6-DANDAN-BE/src/database/migrations/${colors.reset}`,
		);

		// 미리보기 출력
		log("");
		log("변경사항 미리보기:", colors.bright);
		log("═".repeat(80), colors.gray);
		for (const query of sqlInMemory.upQueries.slice(0, 5)) {
			log(query.query, colors.gray);
		}
		if (sqlInMemory.upQueries.length > 5) {
			log(`... 그 외 ${sqlInMemory.upQueries.length - 5}개 쿼리`, colors.gray);
		}
		log("═".repeat(80), colors.gray);

		log("");
		info("다음 단계:");
		log("  1. Migration 파일 검토", colors.gray);
		log("  2. pnpm migration:run 실행", colors.gray);

		await AppDataSource.destroy();
		log("");
		success("작업 완료!");
	} catch (err) {
		log("");
		error("오류 발생!");
		console.error(err);
		process.exit(1);
	}
}

generateMigration();

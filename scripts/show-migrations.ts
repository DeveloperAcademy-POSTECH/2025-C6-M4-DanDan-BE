#!/usr/bin/env ts-node
/**
 * Migration 상태 확인 스크립트
 *
 * 실행된 migration과 대기 중인 migration의 상태를 표시합니다.
 * TypeORM CLI의 hang 문제를 해결하기 위한 커스텀 스크립트입니다.
 *
 * 사용법:
 *   pnpm migration:status
 *
 * 출력 형식:
 *   ✓ 실행됨
 *   ⏳ 대기 중
 */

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
	dim: "\x1b[2m",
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

async function showMigrations() {
	try {
		log("");
		info("DataSource 초기화 중...");
		await AppDataSource.initialize();
		success("DataSource 초기화 완료");

		const env = process.env.NODE_ENV || "development";
		log("");
		info(`환경: ${env}`);
		log(`데이터베이스: ${AppDataSource.options.database}`, colors.gray);

		log("");
		info("Migration 상태 확인 중...");

		// 모든 migration 파일 가져오기
		const allMigrations = AppDataSource.migrations;

		// 실행된 migration 가져오기
		const queryRunner = AppDataSource.createQueryRunner();
		await queryRunner.connect();

		let executedMigrations: { id: number; timestamp: number; name: string }[] =
			[];
		try {
			// migrations 테이블이 있는지 확인
			const hasTable = await queryRunner.hasTable("migrations");
			if (hasTable) {
				executedMigrations = await queryRunner.query(
					'SELECT * FROM "migrations" ORDER BY "id" ASC',
				);
			}
		} catch (_) {
			// migrations 테이블이 없으면 빈 배열 유지
		} finally {
			await queryRunner.release();
		}

		const executedNames = new Set(executedMigrations.map((m) => m.name));

		log("");
		log("═".repeat(80), colors.gray);
		log("Migration 상태", colors.bright);
		log("═".repeat(80), colors.gray);

		if (allMigrations.length === 0) {
			log("");
			warning("Migration 파일이 없습니다.");
			console.log("");
			log(
				"Entity를 만든 후 pnpm migration:gen 명령어로 migration을 생성하세요.",
				colors.gray,
			);
		} else {
			log("");
			let executedCount = 0;
			let pendingCount = 0;

			for (const migration of allMigrations) {
				const migrationName = migration.name;
				const isExecuted = executedNames.has(migrationName);

				if (isExecuted) {
					log(`✓ ${migrationName}`, colors.green);
					executedCount++;
				} else {
					log(`⏳ ${migrationName}`, colors.yellow);
					pendingCount++;
				}
			}

			log("");
			log("─".repeat(80), colors.dim);
			log(
				`총 ${allMigrations.length}개 | 실행됨: ${executedCount} | 대기 중: ${pendingCount}`,
				colors.gray,
			);
			log("─".repeat(80), colors.dim);

			if (pendingCount > 0) {
				log("");
				info("다음 단계:");
				log(
					`  ${pendingCount}개의 대기 중인 migration이 있습니다.`,
					colors.gray,
				);
				log("  pnpm migration:run 명령어로 실행하세요.", colors.gray);
			}
		}

		log("");
		await AppDataSource.destroy();
		success("작업 완료!");
	} catch (err) {
		log("");
		error("오류 발생!");
		console.error(err);
		process.exit(1);
	}
}

showMigrations();

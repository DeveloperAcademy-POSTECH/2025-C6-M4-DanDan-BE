#!/usr/bin/env ts-node
/**
 * Migration 실행 스크립트
 *
 * 대기 중인 모든 migration을 실행합니다.
 * TypeORM CLI의 hang 문제를 해결하기 위한 커스텀 스크립트입니다.
 *
 * 사용법:
 *   pnpm migration:run        # 개발 환경
 *   pnpm migration:run:prod   # 프로덕션 환경
 *
 * 옵션:
 *   --fake    Migration을 실행하지 않고 기록만 추가 (테스트용)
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

async function runMigrations() {
	const args = process.argv.slice(2);
	const isFake = args.includes("--fake");

	try {
		log("");
		info("DataSource 초기화 중...");
		await AppDataSource.initialize();
		success("DataSource 초기화 완료");

		const env = process.env.NODE_ENV || "development";
		log("");
		info(`환경: ${env}`);
		log(`데이터베이스: ${AppDataSource.options.database}`, colors.gray);

		if (isFake) {
			warning("FAKE MODE: Migration을 실행하지 않고 기록만 추가합니다.");
		}

		log("");
		info("Migration 실행 중...");

		const migrations = await AppDataSource.runMigrations({
			transaction: "all",
			fake: isFake,
		});

		if (migrations.length === 0) {
			log("");
			warning("실행할 Migration이 없습니다.");
			console.log("");
			log("모든 Migration이 이미 실행되었습니다.", colors.gray);
			log("pnpm migration:status 명령어로 상태를 확인하세요.", colors.gray);
		} else {
			log("");
			success(`${migrations.length}개의 Migration 실행 완료!`);
			console.log("");
			log("실행된 Migration:", colors.bright);
			for (const migration of migrations) {
				log(`  ✓ ${migration.name}`, colors.green);
			}
		}

		await AppDataSource.destroy();
		log("");
		success("작업 완료!");
	} catch (err) {
		log("");
		error("오류 발생!");
		console.error(err);

		// 오류 발생 시 롤백 안내
		log("");
		warning("Migration 실행 중 오류가 발생했습니다.");
		log("트랜잭션이 자동으로 롤백됩니다.", colors.gray);
		log("");
		info("문제 해결 후 다시 시도하세요:");
		log("  1. Migration 파일 검토 및 수정", colors.gray);
		log("  2. 데이터베이스 상태 확인", colors.gray);
		log("  3. pnpm migration:run 재실행", colors.gray);

		process.exit(1);
	}
}

runMigrations();

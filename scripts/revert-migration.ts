#!/usr/bin/env ts-node
/**
 * Migration 되돌리기 스크립트
 *
 * 가장 최근에 실행된 migration을 되돌립니다.
 * TypeORM CLI의 hang 문제를 해결하기 위한 커스텀 스크립트입니다.
 *
 * 사용법:
 *   pnpm migration:revert        # 개발 환경
 *   pnpm migration:revert:prod   # 프로덕션 환경
 *
 * 옵션:
 *   --fake    Migration을 되돌리지 않고 기록만 제거 (테스트용)
 *
 * 주의:
 *   - 한 번에 하나의 migration만 되돌립니다
 *   - 여러 개를 되돌리려면 여러 번 실행하세요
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

async function revertMigration() {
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
			warning("FAKE MODE: Migration을 되돌리지 않고 기록만 제거합니다.");
		}

		// 실행된 migration 목록 확인
		const executedMigrations = await AppDataSource.showMigrations();

		if (!executedMigrations || executedMigrations) {
			// showMigrations가 true를 반환하면 실행할 migration이 있다는 의미
			// false를 반환하면 모든 migration이 실행됨
		}

		log("");
		warning("가장 최근 Migration을 되돌립니다...");

		await AppDataSource.undoLastMigration({
			transaction: "all",
			fake: isFake,
		});

		log("");
		success("Migration 되돌리기 완료!");

		await AppDataSource.destroy();
		log("");
		success("작업 완료!");
		console.log("");
		info("다음 단계:");
		log("  pnpm migration:status 명령어로 상태를 확인하세요", colors.gray);
	} catch (err: unknown) {
		log("");
		error("오류 발생!");

		if (err instanceof Error) {
			if (
				err.message.includes("No migrations") ||
				err.message.includes("not found")
			) {
				warning("되돌릴 Migration이 없습니다.");
				console.log("");
				log(
					"모든 Migration이 이미 되돌려졌거나 실행된 적이 없습니다.",
					colors.gray,
				);
				log("pnpm migration:status 명령어로 상태를 확인하세요.", colors.gray);
			} else {
				console.error(err);

				log("");
				warning("Migration 되돌리기 중 오류가 발생했습니다.");
				log("트랜잭션이 자동으로 롤백됩니다.", colors.gray);
				log("");
				info("문제 해결 방법:");
				log("  1. Migration 파일 검토", colors.gray);
				log("  2. 데이터베이스 상태 확인", colors.gray);
				log("  3. pnpm migration:status로 현재 상태 확인", colors.gray);
			}
		} else {
			console.error(err);
		}

		process.exit(1);
	}
}

revertMigration();

import "reflect-metadata";
import { AppDataSource } from "@config/typeorm-cli.config";
import { ConquestPeriodSeeder } from "./conquest-period.seeder";
import { TeamSeeder } from "./team.seeder";
import { UserSeeder } from "./user.seeder";
import { UserPeriodStatusSeeder } from "./user-period-status.seeder";
import { ZoneSeeder } from "./zone.seeder";
import { ZoneConquestStatusSeeder } from "./zone-conquest-status.seeder";
import { ZoneTeamScoreSeeder } from "./zone-team-score.seeder";

/**
 * 테스트 데이터 시딩 트리거
 *
 * SEED_TEST_DATA=true 환경변수가 설정되면 테스트 데이터도 함께 시딩됩니다.
 * - 100명의 테스트 사용자 (한국인 이름)
 * - Blue/Yellow 팀 배정 (50:50)
 * - 구역별 점수 (9:6 점령 비율)
 */
const SEED_TEST_DATA = process.env.SEED_TEST_DATA === "true";

/**
 * Database Seeding Main Script
 *
 * 실행 방법:
 * - 기본 시더만: pnpm seed:dev
 * - 테스트 데이터 포함: SEED_TEST_DATA=true pnpm seed:dev
 *
 * 실행 순서:
 * [기본 시더]
 * 1. Team (Blue, Yellow)
 * 2. Zone (15개 구역)
 * 3. ConquestPeriod (첫 번째 기간)
 *
 * [테스트 데이터 시더] (SEED_TEST_DATA=true)
 * 4. User (100명 테스트 사용자)
 * 5. UserPeriodStatus (팀 배정 및 점수)
 * 6. ZoneTeamScore (구역별 팀 점수, 9:6 점령)
 * 7. ZoneConquestStatus (구역별 선두 팀 결정)
 */
async function runSeeders() {
	console.log("🌱 Starting database seeding...\n");

	if (SEED_TEST_DATA) {
		console.log("🧪 Test data seeding is ENABLED\n");
	}

	try {
		// DataSource 초기화
		await AppDataSource.initialize();
		console.log("✅ Database connection established\n");

		// ========================================
		// 기본 시더 (항상 실행)
		// ========================================

		// 1. Team Seeder 실행
		console.log("📦 [1/7] Running Team Seeder...");
		const teamSeeder = new TeamSeeder();
		await teamSeeder.run(AppDataSource);
		console.log("");

		// 2. Zone Seeder 실행
		console.log("📦 [2/7] Running Zone Seeder...");
		const zoneSeeder = new ZoneSeeder();
		await zoneSeeder.run(AppDataSource);
		console.log("");

		// 3. ConquestPeriod Seeder 실행
		console.log("📦 [3/7] Running ConquestPeriod Seeder...");
		const conquestPeriodSeeder = new ConquestPeriodSeeder();
		await conquestPeriodSeeder.run(AppDataSource);
		console.log("");

		// ========================================
		// 테스트 데이터 시더 (SEED_TEST_DATA=true)
		// ========================================

		if (SEED_TEST_DATA) {
			console.log("─".repeat(50));
			console.log("🧪 Running test data seeders...\n");

			// 4. User Seeder 실행 (100명 테스트 사용자)
			console.log("📦 [4/7] Running User Seeder (100 test users)...");
			const userSeeder = new UserSeeder();
			await userSeeder.run(AppDataSource);
			console.log("");

			// 5. UserPeriodStatus Seeder 실행 (팀 배정)
			console.log(
				"📦 [5/7] Running UserPeriodStatus Seeder (team assignment)...",
			);
			const userPeriodStatusSeeder = new UserPeriodStatusSeeder();
			await userPeriodStatusSeeder.run(AppDataSource);
			console.log("");

			// 6. ZoneTeamScore Seeder 실행 (구역별 점수)
			console.log(
				"📦 [6/7] Running ZoneTeamScore Seeder (zone conquest 9:6)...",
			);
			const zoneTeamScoreSeeder = new ZoneTeamScoreSeeder();
			await zoneTeamScoreSeeder.run(AppDataSource);
			console.log("");

			// 7. ZoneConquestStatus Seeder 실행 (구역별 선두 팀)
			console.log(
				"📦 [7/7] Running ZoneConquestStatus Seeder (leading team per zone)...",
			);
			const zoneConquestStatusSeeder = new ZoneConquestStatusSeeder();
			await zoneConquestStatusSeeder.run(AppDataSource);
			console.log("");
		} else {
			console.log("ℹ️  Skipping test data seeders (SEED_TEST_DATA not set)\n");
			console.log("   To include test data, run:");
			console.log("   SEED_TEST_DATA=true pnpm seed:dev\n");
		}

		console.log("🎉 All seeders completed successfully!");
	} catch (error) {
		console.error("❌ Error during seeding:");
		console.error(error);
		process.exit(1);
	} finally {
		// DataSource 종료
		if (AppDataSource.isInitialized) {
			await AppDataSource.destroy();
			console.log("\n✅ Database connection closed");
		}
	}
}

// Seeder 실행
runSeeders();

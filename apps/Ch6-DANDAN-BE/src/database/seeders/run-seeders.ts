import "reflect-metadata";
import { AppDataSource } from "../../config/typeorm-cli.config";
import { ConquestPeriodSeeder } from "./conquest-period.seeder";
import { TeamSeeder } from "./team.seeder";
import { ZoneSeeder } from "./zone.seeder";

/**
 * Database Seeding Main Script
 *
 * 실행 방법:
 * - development: pnpm seed:dev
 * - production: pnpm seed:prod
 *
 * 실행 순서:
 * 1. Team (White, Blue)
 * 2. Zone (15개 구역)
 * 3. ConquestPeriod (첫 번째 기간)
 */
async function runSeeders() {
	console.log("🌱 Starting database seeding...\n");

	try {
		// DataSource 초기화
		await AppDataSource.initialize();
		console.log("✅ Database connection established\n");

		// 1. Team Seeder 실행
		console.log("📦 Running Team Seeder...");
		const teamSeeder = new TeamSeeder();
		await teamSeeder.run(AppDataSource);
		console.log("");

		// 2. Zone Seeder 실행
		console.log("📦 Running Zone Seeder...");
		const zoneSeeder = new ZoneSeeder();
		await zoneSeeder.run(AppDataSource);
		console.log("");

		// 3. ConquestPeriod Seeder 실행
		console.log("📦 Running ConquestPeriod Seeder...");
		const conquestPeriodSeeder = new ConquestPeriodSeeder();
		await conquestPeriodSeeder.run(AppDataSource);
		console.log("");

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

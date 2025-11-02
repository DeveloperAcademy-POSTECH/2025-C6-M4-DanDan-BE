import { DataSource } from "typeorm";
import {
	ConquestPeriod,
	ConquestPeriodStatus,
} from "../../conquest/entity/conquest-period.entity";

/**
 * ConquestPeriod Seeder
 * 첫 번째 정복전 기간 생성
 *
 * 실행 환경: development, production 모두
 *
 * 기간: 다음 월요일 05:00 ~ 1주일
 */
export class ConquestPeriodSeeder {
	async run(dataSource: DataSource): Promise<void> {
		const periodRepository = dataSource.getRepository(ConquestPeriod);

		// 이미 정복전 기간이 존재하는지 확인
		const existingPeriodsCount = await periodRepository.count();
		if (existingPeriodsCount > 0) {
			console.log("✅ ConquestPeriods already exist. Skipping period seeding.");
			return;
		}

		// 다음 월요일 05:00 계산
		const now = new Date();
		const nextMonday = this.getNextMonday(now);
		nextMonday.setHours(5, 0, 0, 0);

		// 종료일 = 시작일 + 7일
		const endDate = new Date(nextMonday);
		endDate.setDate(endDate.getDate() + 7);

		// 첫 번째 정복전 기간 생성
		const period = periodRepository.create({
			weekIndex: 1,
			startDate: nextMonday,
			endDate,
			status: ConquestPeriodStatus.ACTIVE,
			winningTeamId: null,
		});

		await periodRepository.save(period);

		console.log("✅ Successfully seeded first conquest period:");
		console.log(`   - Week Index: ${period.weekIndex}`);
		console.log(`   - Start Date: ${period.startDate.toISOString()}`);
		console.log(`   - End Date: ${period.endDate.toISOString()}`);
		console.log(`   - Status: ${period.status}`);
	}

	/**
	 * 다음 월요일 날짜 반환
	 */
	private getNextMonday(date: Date): Date {
		const result = new Date(date);
		const dayOfWeek = result.getDay();

		// 현재 요일이 월요일(1)이면서 시간이 05:00 이전이면 오늘
		if (dayOfWeek === 1 && result.getHours() < 5) {
			return result;
		}

		// 다음 월요일까지 남은 일수 계산
		// 월요일 = 1, 화요일 = 2, ..., 일요일 = 0
		const daysUntilNextMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;

		result.setDate(result.getDate() + daysUntilNextMonday);
		return result;
	}
}

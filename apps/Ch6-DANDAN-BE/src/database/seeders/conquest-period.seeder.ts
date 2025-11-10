import { getWeekOfMonth } from "@common/util/date.util";
import {
	ConquestPeriod,
	ConquestPeriodStatus,
} from "@conquest/entity/conquest-period.entity";
import { DataSource } from "typeorm";

// Todo: 서버 중단으로 제때 게임주간이 생성이 안될 수도 있는 부분 대응을 여기서 하기

/**
 * ConquestPeriod Seeder
 * 첫 번째 정복전 기간 생성
 *
 * 실행 환경: development, production 모두
 *
 * 기간: 이번 주 월요일 00:00 ~ 1주일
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

		// 이번 주 월요일 00:00 계산
		const now = new Date();
		const currentWeekMonday = this.getCurrentWeekMonday(now);
		currentWeekMonday.setHours(0, 0, 0, 0);

		// 종료일 계산 (시작일 + 6일 23:59:59.999 = 일요일 마지막 순간)
		const endDate = new Date(currentWeekMonday);
		endDate.setDate(endDate.getDate() + 6);
		endDate.setHours(23, 59, 59, 999);

		// 첫 번째 정복전 기간 생성
		const period = periodRepository.create({
			weekIndex: getWeekOfMonth(currentWeekMonday),
			startDate: currentWeekMonday,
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
	 * 현재 주 월요일 날짜 반환
	 *
	 * @param date 기준 날짜
	 * @returns 이번 주 월요일 날짜 (시간은 원본 유지)
	 *
	 * @example
	 * // 2025-11-08 (금요일)에 실행하면 2025-11-03 (월요일) 반환
	 * // 2025-11-10 (월요일)에 실행하면 2025-11-10 (월요일) 반환
	 * // 2025-11-09 (일요일)에 실행하면 2025-11-03 (월요일) 반환
	 */
	private getCurrentWeekMonday(date: Date): Date {
		const result = new Date(date);
		const dayOfWeek = result.getDay();

		// 월요일까지 되돌아가는 일수 계산
		// 일요일(0) → 6일 전, 월요일(1) → 0일 전, 화요일(2) → 1일 전, ...
		const daysBackToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

		result.setDate(result.getDate() - daysBackToMonday);
		return result;
	}
}

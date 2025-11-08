import { Inject, Injectable, LoggerService } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { DailyZoneCheckRepository } from "../repository/daily-zone-check.repository";

/**
 * 산책 스케줄러
 * - Daily Zone Check 데이터 정리
 */
@Injectable()
export class WalkScheduler {
	constructor(
		@Inject(WINSTON_MODULE_NEST_PROVIDER)
		private readonly logger: LoggerService,
		private readonly dailyZoneCheckRepository: DailyZoneCheckRepository,
	) {}

	/**
	 * 매일 자정 05분 - Daily Zone Check 정리
	 * - 어제 이전 데이터 삭제
	 */
	@Cron("5 0 * * *", {
		name: "daily-zone-check-cleanup",
		timeZone: "Asia/Seoul",
	})
	async handleDailyZoneCheckCleanup() {
		this.logger.log("=== Daily Zone Check Cleanup Started ===");
		try {
			// 어제 자정 이전 데이터 삭제
			const yesterday = new Date();
			yesterday.setDate(yesterday.getDate() - 1);
			yesterday.setHours(23, 59, 59, 999);

			const deletedCount =
				await this.dailyZoneCheckRepository.deleteOldRecords(yesterday);

			this.logger.log(
				`Daily zone check cleanup completed: ${deletedCount} records deleted`,
			);
		} catch (error) {
			this.logger.error(
				`Daily zone check cleanup failed: ${error.message}`,
				error.stack,
			);
		}
	}
}

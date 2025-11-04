import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { ConquestService } from "../service/conquest.service";
import { RedisCacheService } from "../service/redis-cache.service";

/**
 * 정복전 스케줄러
 * - Cron Job을 통한 주기적인 작업 실행
 * - 정복전 기간 전환, 집계 동기화, 캐시 워밍업 등
 */
@Injectable()
export class ConquestScheduler {
	// TODO: WinstonModule 로거로 변경하기
	private readonly logger = new Logger(ConquestScheduler.name);

	constructor(
		private readonly conquestService: ConquestService,
		private readonly cacheService: RedisCacheService,
	) {}

	/**
	 * 매주 월요일 05:00 - 정복전 기간 전환
	 * - 이전 기간 종료 및 승자 결정
	 * - 랭킹 스냅샷 생성
	 * - 새 기간 시작
	 * - 모든 사용자에게 팀 재배정
	 */
	@Cron("0 5 * * 1", {
		name: "period-transition",
		timeZone: "Asia/Seoul",
	})
	async handlePeriodTransition() {
		this.logger.log("=== Period Transition Started ===");
		try {
			// TODO: Phase 3.2 및 3.3에서 구현
			this.logger.log("Period transition completed successfully");
		} catch (error) {
			this.logger.error(
				`Period transition failed: ${error.message}`,
				error.stack,
			);
		}
	}

	/**
	 * 매시간 정각 - 집계 테이블 동기화
	 * - zone_team_score 동기화
	 * - zone_conquest_status 동기화
	 */
	@Cron(CronExpression.EVERY_HOUR, {
		name: "aggregation-sync",
		timeZone: "Asia/Seoul",
	})
	async handleAggregationSync() {
		this.logger.debug("=== Aggregation Sync Started ===");
		try {
			// TODO: Phase 3.4에서 구현
			this.logger.debug("Aggregation sync completed");
		} catch (error) {
			this.logger.error(
				`Aggregation sync failed: ${error.message}`,
				error.stack,
			);
		}
	}

	/**
	 * 매 5분마다 - 랭킹 캐시 워밍업
	 * - 자주 조회되는 랭킹 데이터를 미리 캐싱
	 * - 캐시 만료 직전에 갱신하여 사용자 경험 향상
	 */
	@Cron(CronExpression.EVERY_5_MINUTES, {
		name: "cache-warmup",
		timeZone: "Asia/Seoul",
	})
	async handleCacheWarmup() {
		this.logger.debug("=== Cache Warmup Started ===");
		try {
			// TODO: Phase 3.3에서 구현
			this.logger.debug("Cache warmup completed");
		} catch (error) {
			this.logger.error(`Cache warmup failed: ${error.message}`, error.stack);
		}
	}

	/**
	 * 매일 자정 05분 - 일일 데이터 정리
	 * - 이전 날짜의 daily_zone_check 데이터 삭제
	 * - 오래된 캐시 정리
	 */
	@Cron("5 0 * * *", {
		name: "daily-cleanup",
		timeZone: "Asia/Seoul",
	})
	async handleDailyCleanup() {
		this.logger.debug("=== Daily Cleanup Started ===");
		try {
			// TODO: Phase 3.3에서 구현
			this.logger.debug("Daily cleanup completed");
		} catch (error) {
			this.logger.error(`Daily cleanup failed: ${error.message}`, error.stack);
		}
	}
}

import { Inject, Injectable, LoggerService } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { ConquestService } from "../service/conquest.service";
import { RedisCacheService } from "../service/redis-cache.service";

/**
 * 정복전 스케줄러
 * - Cron Job을 통한 주기적인 작업 실행
 * - 정복전 기간 전환, 집계 동기화, 캐시 워밍업 등
 */
@Injectable()
export class ConquestScheduler {
	constructor(
		@Inject(WINSTON_MODULE_NEST_PROVIDER)
		private readonly logger: LoggerService,
		private readonly conquestService: ConquestService,
		private readonly cacheService: RedisCacheService,
	) {}

	/**
	 * 매주 월요일 00:00 - 정복전 기간 전환
	 * - 이전 기간 종료 및 승자 결정
	 * - 랭킹 스냅샷 생성
	 * - 새 기간 시작
	 * - 이전 주기의 팀 배정 유지
	 */
	@Cron("0 0 * * 1", {
		name: "period-transition",
		timeZone: "Asia/Seoul",
	})
	async handlePeriodTransition() {
		this.logger.log("=== Period Transition Started ===");
		try {
			// 1. 현재 활성 기간 조회
			const currentPeriod = await this.conquestService.getCurrentPeriod();
			this.logger.log(
				`Current period: ${currentPeriod.id} (Week ${currentPeriod.weekIndex})`,
			);

			// 2. 이전 기간 종료 및 승자 결정
			this.logger.log("Step 1: Completing current period...");
			await this.conquestService.completePeriod(currentPeriod.id);

			// 3. 랭킹 스냅샷 생성 (히스토리용)
			this.logger.log("Step 2: Creating rank snapshots...");
			await this.conquestService.createRankSnapshots(currentPeriod.id);

			// 4. 새 기간 시작
			this.logger.log("Step 3: Starting new period...");
			const newPeriod = await this.conquestService.startNewPeriod();
			this.logger.log(
				`New period created: ${newPeriod.id} (Week ${newPeriod.weekIndex})`,
			);

			// 5. 이전 주기의 팀 배정 유지 (새 주기로 복사)
			this.logger.log("Step 4: Copying team assignments to new period...");
			await this.conquestService.copyTeamAssignmentsToNewPeriod(
				currentPeriod.id,
				newPeriod.id,
			);

			// 6. 모든 캐시 무효화 (새 기간이 시작되었으므로)
			this.logger.log("Step 5: Invalidating all caches...");
			await this.cacheService.invalidateAllForPeriod(currentPeriod.id);
			await this.cacheService.invalidateAllForPeriod(newPeriod.id);

			this.logger.log(
				`=== Period Transition Completed Successfully (Week ${currentPeriod.weekIndex} → Week ${newPeriod.weekIndex}) ===`,
			);
		} catch (error) {
			this.logger.error(
				`Period transition failed: ${error.message}`,
				error.stack,
			);
			// TODO: Phase 4 - 알림 전송 (Slack, Discord 등)
		}
	}

	/**
	 * 매시간 정각 - 집계 테이블 동기화
	 * - zone_team_score 동기화 (MVP: 이벤트로 실시간 업데이트되므로 스킵)
	 * - zone_conquest_status 동기화 (안전장치: zone_team_score 기반 재계산)
	 */
	@Cron(CronExpression.EVERY_HOUR, {
		name: "aggregation-sync",
		timeZone: "Asia/Seoul",
	})
	async handleAggregationSync() {
		this.logger.debug("=== Aggregation Sync Started ===");
		try {
			// 1. 현재 활성 기간 조회
			const currentPeriod = await this.conquestService.getCurrentPeriod();

			// 2. 모든 집계 테이블 동기화
			await this.conquestService.syncAllAggregations(currentPeriod.id);

			this.logger.debug(
				`Aggregation sync completed for period ${currentPeriod.id} (Week ${currentPeriod.weekIndex})`,
			);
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
	// todo: 나중에 다시 이해하기
	@Cron(CronExpression.EVERY_5_MINUTES, {
		name: "cache-warmup",
		timeZone: "Asia/Seoul",
	})
	async handleCacheWarmup() {
		this.logger.debug("=== Cache Warmup Started ===");
		try {
			// 1. 현재 활성 기간 조회
			const currentPeriod = await this.conquestService.getCurrentPeriod();

			// 2. 모든 팀 조회
			const teams = await this.conquestService.getAllTeams();

			// 3. 각 팀의 통계 캐시 워밍업
			const warmupPromises: Promise<any>[] = teams.map(async (team) => {
				try {
					// 팀 통계 조회 (캐시 저장됨)
					await this.conquestService.getTeamStats(currentPeriod.id, team.id);
				} catch (error) {
					this.logger.warn(
						`Cache warmup failed for team ${team.teamName}: ${error.message}`,
					);
				}
			});

			// 4. 전체 랭킹 캐시 워밍업 (첫 페이지만 캐싱)
			warmupPromises.push(
				this.conquestService.getOverallRanking(currentPeriod.id, 1, 40),
			);

			// 5. 팀 간 랭킹 캐시 워밍업 (점령 구역 수 기준)
			warmupPromises.push(
				this.conquestService.getTeamsRanking(currentPeriod.id),
			);

			// 6. 구역 상태 캐시 워밍업
			warmupPromises.push(
				this.conquestService.getZonesConquestStatus(currentPeriod.id),
			);

			// 7. 모든 워밍업 작업 실행 (병렬)
			await Promise.allSettled(warmupPromises);

			this.logger.debug(
				`Cache warmup completed for ${teams.length} teams + overall ranking + teams ranking + zone status`,
			);
		} catch (error) {
			this.logger.error(`Cache warmup failed: ${error.message}`, error.stack);
		}
	}

	/**
	 * 매일 자정 05분 - 일일 데이터 정리
	 * - 이전 날짜의 daily_zone_check 데이터 삭제 (향후 구현)
	 * - 오래된 캐시 정리 (향후 구현)
	 */
	@Cron("5 0 * * *", {
		name: "daily-cleanup",
		timeZone: "Asia/Seoul",
	})
	async handleDailyCleanup() {
		this.logger.debug("=== Daily Cleanup Started ===");
		try {
			// TODO: Phase 4 - daily_zone_check 테이블 구현 후 정리 로직 추가
			// NOTE: 이건 데이터 분석을 위해서 따로 데이터로 백업해도 괜찮을듯
			// 예: await this.dailyZoneCheckService.deleteOldRecords(yesterday);

			// TODO: Phase 4 - Redis 캐시 정리 (필요 시)
			// 예: await this.cacheService.cleanupExpiredKeys();

			this.logger.debug("Daily cleanup completed (no-op for now)");
		} catch (error) {
			this.logger.error(`Daily cleanup failed: ${error.message}`, error.stack);
		}
	}
}

import { Inject, Injectable, LoggerService } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { ConquestService } from "../service/conquest.service";
import { RedisCacheService } from "../service/redis-cache.service";

/**
 * 점수 획득 이벤트 페이로드
 */
export interface ScoreAcquiredEvent {
	userId: string;
	periodId: string;
	zoneId: number;
	teamId: string;
	points: number;
}

/**
 * 정복전 이벤트 리스너
 * - 점수 획득 시 구역 정복 상태 실시간 업데이트
 * - 점수 획득 시 캐시 무효화 처리
 * - 비동기 이벤트 처리로 메인 트랜잭션에 영향 없음
 */
@Injectable()
export class ConquestEventListener {
	constructor(
		private readonly conquestService: ConquestService,
		private readonly cacheService: RedisCacheService,
		@Inject(WINSTON_MODULE_NEST_PROVIDER)
		private readonly logger: LoggerService,
	) {}

	/**
	 * 점수 획득 이벤트 처리
	 * - 구역 정복 상태 실시간 업데이트
	 * - 관련된 모든 캐시를 무효화
	 */
	@OnEvent("score.acquired", { async: true })
	async handleScoreAcquired(event: ScoreAcquiredEvent) {
		this.logger.log(
			`Handling score.acquired event: user=${event.userId}, period=${event.periodId}, zone=${event.zoneId}`,
		);

		try {
			const { userId, periodId, zoneId, teamId } = event;

			// 1. zone_conquest_status 즉시 업데이트 (DB 업데이트)
			await this.conquestService.updateSingleZoneConquestStatus(
				periodId,
				zoneId,
			);

			// 2. 병렬로 캐시 무효화 실행 (성능 최적화)
			await Promise.allSettled([
				// 랭킹 관련 캐시 무효화
				this.cacheService.invalidateRankings(periodId),

				// 구역 상태 캐시 무효화 (선두 팀 변경 가능성)
				this.cacheService.invalidateZoneStatus(periodId),

				// 특정 사용자 순위 캐시 무효화
				this.cacheService.invalidateUserRank(periodId, userId),

				// 특정 팀 캐시 무효화 (팀 랭킹 + 통계)
				this.cacheService.invalidateTeamCache(periodId, teamId),
			]);

			this.logger.log(
				`Zone ${zoneId} conquest status updated and caches invalidated for period ${periodId}`,
			);
		} catch (error) {
			this.logger.error(
				`Error handling score.acquired event: ${error.message}`,
				error.stack,
			);
			// 에러를 throw하지 않음 - 이벤트 핸들러 크래시 방지
		}
	}

	/**
	 * 정복전 기간 종료 이벤트 처리
	 * - 해당 기간의 모든 캐시를 무효화
	 */
	@OnEvent("conquest.period.completed", { async: true })
	async handlePeriodCompleted(event: { periodId: string }) {
		this.logger.log(`Handling period.completed event: ${event.periodId}`);

		try {
			await this.cacheService.invalidateAllForPeriod(event.periodId);
			this.logger.log(`Cleared all caches for period: ${event.periodId}`);
		} catch (error) {
			this.logger.error(
				`Error handling period.completed event: ${error.message}`,
				error.stack,
			);
		}
	}

	/**
	 * 정복전 기간 시작 이벤트 처리
	 * - 새 기간 시작 시 이전 기간 캐시 정리
	 */
	@OnEvent("conquest.period.started", { async: true })
	async handlePeriodStarted(event: { periodId: string }) {
		this.logger.log(`Handling period.started event: ${event.periodId}`);

		try {
			// 새 기간 시작 시 특별히 할 작업은 없음
			// 필요시 여기에 추가 로직 구현
			this.logger.log(`New period started: ${event.periodId}`);
		} catch (error) {
			this.logger.error(
				`Error handling period.started event: ${error.message}`,
				error.stack,
			);
		}
	}
}

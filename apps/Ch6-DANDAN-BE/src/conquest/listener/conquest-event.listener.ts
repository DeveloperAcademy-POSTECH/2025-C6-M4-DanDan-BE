import { Inject, Injectable, LoggerService } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { ConquestService } from "../service/conquest.service";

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
 * - 비동기 이벤트 처리로 메인 트랜잭션에 영향 없음
 */
@Injectable()
export class ConquestEventListener {
	constructor(
		private readonly conquestService: ConquestService,
		@Inject(WINSTON_MODULE_NEST_PROVIDER)
		private readonly logger: LoggerService,
	) {}

	/**
	 * 점수 획득 이벤트 처리
	 * - 구역 정복 상태 실시간 업데이트
	 */
	@OnEvent("score.acquired", { async: true })
	async handleScoreAcquired(event: ScoreAcquiredEvent) {
		this.logger.log(
			`Handling score.acquired event: user=${event.userId}, period=${event.periodId}, zone=${event.zoneId}`,
		);

		try {
			const { periodId, zoneId } = event;

			// zone_conquest_status 즉시 업데이트 (DB 업데이트)
			await this.conquestService.updateSingleZoneConquestStatus(
				periodId,
				zoneId,
			);

			this.logger.log(
				`Zone ${zoneId} conquest status updated for period ${periodId}`,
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
	 */
	@OnEvent("conquest.period.completed", { async: true })
	async handlePeriodCompleted(event: { periodId: string }) {
		this.logger.log(`Handling period.completed event: ${event.periodId}`);

		try {
			// 캐싱 비활성화 상태 - 추후 재적용 시 여기에 캐시 무효화 로직 추가
			this.logger.log(`Period completed: ${event.periodId}`);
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

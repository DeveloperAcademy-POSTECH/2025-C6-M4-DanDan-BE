import { Injectable } from "@nestjs/common";
import { DailyZoneCheckRepository } from "../repository/daily-zone-check.repository";
import { ScoreAcquisitionRepository } from "../repository/score-acquisition.repository";
import { WalkCompletionRepository } from "../repository/walk-completion.repository";

/**
 * 산책 비즈니스 로직 서비스
 */
@Injectable()
export class WalkService {
	constructor(
		private readonly walkCompletionRepository: WalkCompletionRepository,
		private readonly scoreAcquisitionRepository: ScoreAcquisitionRepository,
		private readonly dailyZoneCheckRepository: DailyZoneCheckRepository,
	) {}

	/**
	 * 산책 완료 처리
	 */
	async completeWalk() {
		// TODO: 구현 예정
		return null;
	}

	/**
	 * 오늘의 산책 체크 상태 조회
	 */
	async getDailyCheck() {
		// TODO: 구현 예정
		return [];
	}

	/**
	 * 점수 획득 처리
	 */
	async acquireScore() {
		// TODO: 구현 예정
		return null;
	}
}

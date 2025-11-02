import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ScoreAcquisition } from "../entity/score-acquisition.entity";

/**
 * 점수 획득 리포지토리
 */
@Injectable()
export class ScoreAcquisitionRepository {
	constructor(
		@InjectRepository(ScoreAcquisition)
		private readonly repo: Repository<ScoreAcquisition>,
	) {}

	/**
	 * 산책 완료 기록 ID로 점수 획득 기록 조회
	 */
	async findByWalkCompletionId(
		walkCompletionId: string,
	): Promise<ScoreAcquisition | null> {
		return await this.repo.findOne({
			where: {
				walkCompletionId,
			},
		});
	}

	/**
	 * 사용자의 특정 기간 점수 획득 기록 조회
	 */
	async findByUserAndPeriod(
		userId: string,
		periodId: string,
	): Promise<ScoreAcquisition[]> {
		return await this.repo.find({
			where: {
				userId,
				periodId,
			},
			order: {
				acquiredAt: "DESC",
			},
		});
	}
}

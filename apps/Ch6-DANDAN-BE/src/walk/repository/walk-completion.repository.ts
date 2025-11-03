import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { WalkCompletion } from "../entity/walk-completion.entity";

/**
 * 산책 완료 리포지토리
 */
@Injectable()
export class WalkCompletionRepository {
	constructor(
		@InjectRepository(WalkCompletion)
		private readonly repo: Repository<WalkCompletion>,
	) {}

	/**
	 * 사용자의 특정 구역, 특정 날짜 산책 완료 기록 조회
	 */
	async findByUserZoneAndDate(
		userId: string,
		zoneId: number,
		completionDate: Date,
	): Promise<WalkCompletion | null> {
		return await this.repo.findOne({
			where: {
				userId,
				zoneId,
				completionDate,
			},
		});
	}

	/**
	 * 사용자의 특정 기간 산책 완료 기록 조회
	 */
	async findByUserAndPeriod(
		userId: string,
		periodId: string,
	): Promise<WalkCompletion[]> {
		return await this.repo.find({
			where: {
				userId,
				periodId,
			},
			order: {
				completionDate: "DESC",
			},
		});
	}

	/**
	 * 산책 완료 기록 생성
	 */
	async createWalkCompletion(data: {
		userId: string;
		periodId: string;
		zoneId: number;
		completedAt?: Date;
		completionDate: Date;
		startLatitude?: number;
		startLongitude?: number;
		endLatitude?: number;
		endLongitude?: number;
	}): Promise<WalkCompletion> {
		const walkCompletion = this.repo.create({
			...data,
			completedAt: data.completedAt || new Date(),
		});
		return await this.repo.save(walkCompletion);
	}

	/**
	 * ID로 산책 완료 기록 조회
	 */
	async findById(id: string): Promise<WalkCompletion | null> {
		return await this.repo.findOne({
			where: { id },
		});
	}
}

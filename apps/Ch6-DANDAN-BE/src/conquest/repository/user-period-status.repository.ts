import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UserPeriodStatus } from "../entity/user-period-status.entity";

/**
 * 사용자 기간별 상태 리포지토리
 */
@Injectable()
export class UserPeriodStatusRepository {
	constructor(
		@InjectRepository(UserPeriodStatus)
		private readonly repo: Repository<UserPeriodStatus>,
	) {}

	/**
	 * 사용자와 기간으로 상태 조회
	 */
	async findByUserAndPeriod(
		userId: string,
		periodId: string,
	): Promise<UserPeriodStatus | null> {
		return await this.repo.findOne({
			where: { userId, periodId },
			relations: ["user", "team", "period"],
		});
	}

	/**
	 * 기간과 팀으로 팀 내 랭킹 조회
	 */
	async findTeamRanking(
		periodId: string,
		teamId: string,
		limit = 100,
	): Promise<UserPeriodStatus[]> {
		return await this.repo.find({
			where: { periodId, teamId },
			relations: ["user"],
			order: { totalScore: "DESC" },
			take: limit,
		});
	}

	/**
	 * 기간별 전체 랭킹 조회
	 */
	async findOverallRanking(
		periodId: string,
		limit = 100,
	): Promise<UserPeriodStatus[]> {
		return await this.repo.find({
			where: { periodId },
			relations: ["user", "team"],
			order: { totalScore: "DESC" },
			take: limit,
		});
	}
}

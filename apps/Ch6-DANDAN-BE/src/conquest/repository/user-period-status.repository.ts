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
	 * - 같은 점수일 때 먼저 취득한 사람이 높은 순위
	 */
	async findTeamRanking(
		periodId: string,
		teamId: string,
		limit = 100,
		offset = 0,
	): Promise<UserPeriodStatus[]> {
		return await this.repo.find({
			where: { periodId, teamId },
			relations: ["user", "team"],
			order: {
				totalScore: "DESC",
				firstAcquiredAt: "ASC",
				createdAt: "ASC",
			},
			take: limit,
			skip: offset,
		});
	}

	async findTeamRankingOverall(
		periodId: string,
		teamId: string,
	): Promise<UserPeriodStatus[]> {
		return await this.repo.find({
			where: { periodId, teamId },
			relations: ["user", "team"],
			order: {
				totalScore: "DESC",
				firstAcquiredAt: "ASC",
				createdAt: "ASC",
			},
		});
	}

	/**
	 * 팀 내 총 사용자 수 조회
	 */
	async countByTeam(periodId: string, teamId: string): Promise<number> {
		return await this.repo.count({
			where: { periodId, teamId },
		});
	}

	/**
	 * 기간별 전체 랭킹 조회
	 * - 같은 점수일 때 먼저 취득한 사람이 높은 순위
	 */
	async findOverallRanking(
		periodId: string,
		limit = 100,
		offset = 0,
	): Promise<UserPeriodStatus[]> {
		return await this.repo.find({
			where: { periodId },
			relations: ["user", "team"],
			order: {
				totalScore: "DESC",
				firstAcquiredAt: "ASC",
				createdAt: "ASC",
			},
			take: limit,
			skip: offset,
		});
	}

	/**
	 * 기간별 총 사용자 수 조회
	 */
	async countByPeriod(periodId: string): Promise<number> {
		return await this.repo.count({
			where: { periodId },
		});
	}

	/**
	 * 특정 Period의 팀별 인원 수 조회
	 */
	async getTeamMemberCounts(
		periodId: string,
	): Promise<Array<{ teamId: string; count: number }>> {
		return await this.repo
			.createQueryBuilder("ups")
			.select("ups.teamId", "teamId")
			.addSelect("COUNT(*)", "count")
			.where("ups.periodId = :periodId", { periodId })
			.groupBy("ups.teamId")
			.getRawMany();
	}

	/**
	 * UserPeriodStatus 생성
	 */
	async create(data: {
		userId: string;
		periodId: string;
		teamId: string;
		totalScore?: number;
	}): Promise<UserPeriodStatus> {
		const status = this.repo.create({
			userId: data.userId,
			periodId: data.periodId,
			teamId: data.teamId,
			totalScore: data.totalScore || 0,
		});
		return await this.repo.save(status);
	}

	/**
	 * UserPeriodStatus 일괄 생성 (배치 삽입)
	 */
	async createMany(
		data: Array<{
			userId: string;
			periodId: string;
			teamId: string;
			totalScore?: number;
		}>,
	): Promise<void> {
		if (data.length === 0) return;

		const entities = data.map((item) =>
			this.repo.create({
				userId: item.userId,
				periodId: item.periodId,
				teamId: item.teamId,
				totalScore: item.totalScore || 0,
			}),
		);

		// 배치 삽입 (효율적)
		await this.repo.insert(entities);
	}

	/**
	 * 특정 기간의 모든 사용자 상태 조회 (전체)
	 */
	async findAllByPeriod(periodId: string): Promise<UserPeriodStatus[]> {
		return await this.repo.find({
			where: { periodId },
			relations: ["user", "team"],
			order: { totalScore: "DESC" },
		});
	}
}

import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { RankSnapshot } from "../entity/rank-snapshot.entity";

/**
 * 랭킹 스냅샷 리포지토리
 */
@Injectable()
export class RankSnapshotRepository {
	constructor(
		@InjectRepository(RankSnapshot)
		private readonly repo: Repository<RankSnapshot>,
	) {}

	/**
	 * 사용자의 특정 기간 스냅샷 조회
	 */
	async findByUserAndPeriod(
		userId: string,
		periodId: string,
	): Promise<RankSnapshot | null> {
		return await this.repo.findOne({
			where: { userId, periodId },
			relations: ["team", "period"],
		});
	}

	/**
	 * 사용자의 전체 히스토리 조회 (최신순)
	 */
	async findUserHistory(userId: string): Promise<RankSnapshot[]> {
		return await this.repo.find({
			where: { userId },
			relations: ["team", "period"],
			order: { createdAt: "DESC" },
		});
	}

	/**
	 * 사용자의 전체 히스토리 조회 (페이지네이션, 최신순)
	 * - period_user_map LEFT JOIN 추가하여 지도 이미지 URL 포함
	 * // question: 이렇게 조인이 늘어나면 성능은 괜찮은건가? 궁금
	 */
	async findUserHistoryPaginated(
		userId: string,
		limit: number,
		offset: number,
	): Promise<[RankSnapshot[], number]> {
		const queryBuilder = this.repo
			.createQueryBuilder("rs")
			.leftJoinAndSelect("rs.period", "period")
			.leftJoinAndSelect("rs.team", "team")
			.leftJoinAndMapOne(
				"rs.periodUserMap",
				"period_user_map",
				"pum",
				"pum.periodId = rs.periodId AND pum.userId = rs.userId",
			)
			.where("rs.userId = :userId", { userId })
			.orderBy("rs.createdAt", "DESC")
			.skip(offset)
			.take(limit);

		return await queryBuilder.getManyAndCount();
	}

	/**
	 * 기간별 전체 랭킹 조회
	 */
	async findPeriodRanking(
		periodId: string,
		limit = 100,
	): Promise<RankSnapshot[]> {
		return await this.repo.find({
			where: { periodId },
			relations: ["user", "team"],
			order: { rankOverall: "ASC" },
			take: limit,
		});
	}

	/**
	 * 기간별 팀 내 랭킹 조회
	 */
	async findPeriodTeamRanking(
		periodId: string,
		teamId: string,
		limit = 100,
	): Promise<RankSnapshot[]> {
		return await this.repo.find({
			where: { periodId, teamId },
			relations: ["user"],
			order: { rankInTeam: "ASC" },
			take: limit,
		});
	}

	/**
	 * 랭킹 스냅샷 일괄 생성
	 */
	async createMany(
		snapshots: Partial<RankSnapshot>[],
	): Promise<RankSnapshot[]> {
		const entities = this.repo.create(snapshots);
		return await this.repo.save(entities);
	}
}

import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ZoneTeamScore } from "../entity/zone-team-score.entity";

/**
 * 구역 팀 점수 리포지토리
 */
@Injectable()
export class ZoneTeamScoreRepository {
	constructor(
		@InjectRepository(ZoneTeamScore)
		private readonly repo: Repository<ZoneTeamScore>,
	) {}

	/**
	 * 기간, 구역, 팀으로 점수 조회
	 */
	async findByPeriodZoneAndTeam(
		periodId: string,
		zoneId: number,
		teamId: string,
	): Promise<ZoneTeamScore | null> {
		return await this.repo.findOne({
			where: { periodId, zoneId, teamId },
		});
	}

	/**
	 * 기간 내 모든 구역의 팀 점수 조회 (전체 구역)
	 */
	async findAllZoneScoresByPeriod(periodId: string): Promise<ZoneTeamScore[]> {
		return await this.repo.find({
			where: { periodId },
			relations: ["team", "zone"],
			order: { zoneId: "ASC", totalScore: "DESC" },
		});
	}

	/**
	 * 특정 구역의 팀별 점수 조회 (점수 순)
	 */
	async findZoneScoresByPeriod(
		periodId: string,
		zoneId: number,
	): Promise<ZoneTeamScore[]> {
		return await this.repo.find({
			where: { periodId, zoneId },
			relations: ["team"],
			order: { totalScore: "DESC" },
		});
	}

	/**
	 * 기간 내 특정 팀의 모든 구역 점수 조회
	 */
	async findTeamScoresInPeriod(
		periodId: string,
		teamId: string,
	): Promise<ZoneTeamScore[]> {
		return await this.repo.find({
			where: { periodId, teamId },
			relations: ["zone"],
			order: { zoneId: "ASC" },
		});
	}

	/**
	 * ZoneTeamScore Upsert (Insert or Update)
	 */
	async upsert(data: {
		periodId: string;
		zoneId: number;
		teamId: string;
		totalScore: number;
	}): Promise<void> {
		await this.repo.upsert(
			{
				periodId: data.periodId,
				zoneId: data.zoneId,
				teamId: data.teamId,
				totalScore: data.totalScore,
				updatedAt: new Date(),
			},
			["periodId", "zoneId", "teamId"],
		);
	}

	/**
	 * 기간별 모든 ZoneTeamScore 삭제 (재계산 시 사용)
	 */
	async deleteByPeriod(periodId: string): Promise<void> {
		await this.repo.delete({ periodId });
	}
}

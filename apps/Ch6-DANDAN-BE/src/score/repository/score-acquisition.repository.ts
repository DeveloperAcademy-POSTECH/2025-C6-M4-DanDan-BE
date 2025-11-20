import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Between, Repository } from "typeorm";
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

	/**
	 * 사용자의 특정 기간 및 날짜 범위 내 점수 획득 개수 조회
	 * (오늘 획득한 점수 계산에 사용)
	 */
	async countByUserPeriodAndDateRange(
		userId: string,
		periodId: string,
		startDate: Date,
		endDate: Date,
	): Promise<number> {
		return await this.repo.count({
			where: {
				userId,
				periodId,
				acquiredAt: Between(startDate, endDate),
			},
		});
	}

	/**
	 * 사용자의 특정 날짜 점수 합계 조회
	 * @param userId 사용자 ID
	 * @param date 조회할 날짜 (UTC 기준)
	 * @returns 해당 날짜의 점수 합계
	 */
	async getUserDailyScore(userId: string, date: Date): Promise<number> {
		const result = await this.repo
			.createQueryBuilder("sa")
			.select("COALESCE(SUM(sa.points), 0)", "totalPoints")
			.where("sa.userId = :userId", { userId })
			.andWhere("DATE(sa.acquiredAt) = DATE(:date)", { date })
			.getRawOne<{ totalPoints: string }>();

		return Number.parseInt(result?.totalPoints || "0", 10);
	}

	/**
	 * 사용자의 특정 기간 총 산책 거리 조회
	 * @param userId 사용자 ID
	 * @param periodId 정복전 기간 ID
	 * @returns 해당 기간의 총 산책 거리 (km)
	 */
	async getTotalDistanceByUserAndPeriod(
		userId: string,
		periodId: string,
	): Promise<number> {
		const result = await this.repo
			.createQueryBuilder("sa")
			.innerJoin("zone", "z", "z.id = sa.zoneId")
			.select("COALESCE(SUM(z.distanceKm), 0)", "totalDistance")
			.where("sa.userId = :userId", { userId })
			.andWhere("sa.periodId = :periodId", { periodId })
			.andWhere("z.distanceKm IS NOT NULL")
			.getRawOne<{ totalDistance: string }>();

		return Number.parseFloat(result?.totalDistance || "0");
	}

	/**
	 * 사용자의 여러 기간 총 산책 거리 일괄 조회 (배치 쿼리)
	 * @param userId 사용자 ID
	 * @param periodIds 정복전 기간 ID 배열
	 * @returns Map<periodId, totalDistanceKm>
	 */
	async getTotalDistanceByUserAndPeriods(
		userId: string,
		periodIds: string[],
	): Promise<Map<string, number>> {
		if (periodIds.length === 0) {
			return new Map();
		}

		const results = await this.repo
			.createQueryBuilder("sa")
			.innerJoin("zone", "z", "z.id = sa.zoneId")
			.select("sa.periodId", "periodId")
			.addSelect("COALESCE(SUM(z.distanceKm), 0)", "totalDistance")
			.where("sa.userId = :userId", { userId })
			.andWhere("sa.periodId IN (:...periodIds)", { periodIds })
			.andWhere("z.distanceKm IS NOT NULL")
			.groupBy("sa.periodId")
			.getRawMany<{ periodId: string; totalDistance: string }>();

		return new Map(
			results.map((r) => [r.periodId, Number.parseFloat(r.totalDistance) || 0]),
		);
	}
}

import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PeriodTeamMap } from "../entity/period-map.entity";

/**
 * 기간별 정복 지도 리포지토리
 */
@Injectable()
export class PeriodTeamMapRepository {
	constructor(
		@InjectRepository(PeriodTeamMap)
		private readonly repo: Repository<PeriodTeamMap>,
	) {}

	/**
	 * 기간별 정복 지도 조회
	 */
	async findByPeriod(periodId: string): Promise<PeriodTeamMap | null> {
		return await this.repo.findOne({
			where: { periodId },
			relations: ["period"],
		});
	}

	/**
	 * 정복 지도 저장
	 */
	async save(periodTeamMap: Partial<PeriodTeamMap>): Promise<PeriodTeamMap> {
		return await this.repo.save(periodTeamMap);
	}
}

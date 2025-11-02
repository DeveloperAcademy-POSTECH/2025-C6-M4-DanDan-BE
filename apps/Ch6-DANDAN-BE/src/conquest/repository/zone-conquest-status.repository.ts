import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ZoneConquestStatus } from "../entity/zone-conquest-status.entity";

/**
 * 구역 정복 상태 리포지토리
 */
@Injectable()
export class ZoneConquestStatusRepository {
	constructor(
		@InjectRepository(ZoneConquestStatus)
		private readonly repo: Repository<ZoneConquestStatus>,
	) {}

	/**
	 * 기간과 구역으로 정복 상태 조회
	 */
	async findByPeriodAndZone(
		periodId: string,
		zoneId: number,
	): Promise<ZoneConquestStatus | null> {
		return await this.repo.findOne({
			where: { periodId, zoneId },
			relations: ["leadingTeam"],
		});
	}

	/**
	 * 기간 내 모든 구역의 정복 상태 조회
	 */
	async findAllByPeriod(periodId: string): Promise<ZoneConquestStatus[]> {
		return await this.repo.find({
			where: { periodId },
			relations: ["zone", "leadingTeam"],
			order: { zoneId: "ASC" },
		});
	}

	/**
	 * 특정 팀이 선두인 구역들 조회
	 */
	async findByLeadingTeam(
		periodId: string,
		teamId: string,
	): Promise<ZoneConquestStatus[]> {
		return await this.repo.find({
			where: { periodId, leadingTeamId: teamId },
			relations: ["zone"],
			order: { zoneId: "ASC" },
		});
	}
}

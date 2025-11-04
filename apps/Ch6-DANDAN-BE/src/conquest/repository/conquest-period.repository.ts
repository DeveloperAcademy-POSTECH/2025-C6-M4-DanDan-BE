import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import {
	ConquestPeriod,
	ConquestPeriodStatus,
} from "../entity/conquest-period.entity";

/**
 * 정복전 기간 리포지토리
 */
@Injectable()
export class ConquestPeriodRepository {
	constructor(
		@InjectRepository(ConquestPeriod)
		private readonly repo: Repository<ConquestPeriod>,
	) {}

	/**
	 * ID로 정복전 기간 조회
	 */
	async findById(id: string): Promise<ConquestPeriod | null> {
		return await this.repo.findOne({
			where: { id },
		});
	}

	/**
	 * 현재 활성화된 정복전 기간 조회
	 */
	async findActivePeriod(): Promise<ConquestPeriod | null> {
		return await this.repo.findOne({
			where: { status: ConquestPeriodStatus.ACTIVE },
			order: { startDate: "DESC" },
		});
	}

	/**
	 * 주차 번호로 정복전 기간 조회
	 */
	async findByWeekIndex(weekIndex: number): Promise<ConquestPeriod | null> {
		return await this.repo.findOne({
			where: { weekIndex },
		});
	}
}

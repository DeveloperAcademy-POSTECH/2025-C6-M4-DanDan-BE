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
	 * ID로 정복전 기간 조회 (승리 팀 포함)
	 */
	async findByIdWithWinningTeam(id: string): Promise<ConquestPeriod | null> {
		return await this.repo.findOne({
			where: { id },
			relations: ["winningTeam"],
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

	/**
	 * 마지막 정복전 기간 조회 (weekIndex 기준)
	 */
	async findLastPeriod(): Promise<ConquestPeriod | null> {
		return await this.repo.findOne({
			order: { weekIndex: "DESC" },
		});
	}

	/**
	 * 가장 최근에 완료된 정복전 기간 조회 (승리 팀 포함)
	 * - status = 'completed'인 주기 중 endDate 기준 내림차순 정렬
	 */
	async findLatestCompletedPeriod(): Promise<ConquestPeriod | null> {
		return await this.repo.findOne({
			where: { status: ConquestPeriodStatus.COMPLETED },
			order: { endDate: "DESC" },
			relations: ["winningTeam"],
		});
	}

	/**
	 * 정복전 기간 생성
	 */
	async create(data: {
		weekIndex: number;
		startDate: Date;
		endDate: Date;
		status?: ConquestPeriodStatus;
	}): Promise<ConquestPeriod> {
		const period = this.repo.create({
			weekIndex: data.weekIndex,
			startDate: data.startDate,
			endDate: data.endDate,
			status: data.status || ConquestPeriodStatus.ACTIVE,
		});
		return await this.repo.save(period);
	}

	/**
	 * 정복전 기간 업데이트
	 */
	async update(periodId: string, data: Partial<ConquestPeriod>): Promise<void> {
		await this.repo.update({ id: periodId }, data);
	}
}

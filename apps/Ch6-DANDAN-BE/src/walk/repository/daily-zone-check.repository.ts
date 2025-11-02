import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, Repository } from "typeorm";
import { DailyZoneCheck } from "../entity/daily-zone-check.entity";

/**
 * 일일 구역 체크 리포지토리
 */
@Injectable()
export class DailyZoneCheckRepository {
	constructor(
		@InjectRepository(DailyZoneCheck)
		private readonly repo: Repository<DailyZoneCheck>,
	) {}

	/**
	 * 사용자의 특정 날짜 체크 상태 조회
	 */
	async findByUserAndDate(
		userId: string,
		checkDate: Date,
	): Promise<DailyZoneCheck[]> {
		return await this.repo.find({
			where: {
				userId,
				checkDate,
			},
			order: {
				zoneId: "ASC",
			},
		});
	}

	/**
	 * 사용자의 특정 구역, 특정 날짜 체크 상태 조회
	 */
	async findByUserZoneAndDate(
		userId: string,
		zoneId: number,
		checkDate: Date,
	): Promise<DailyZoneCheck | null> {
		return await this.repo.findOne({
			where: {
				userId,
				zoneId,
				checkDate,
			},
		});
	}
}

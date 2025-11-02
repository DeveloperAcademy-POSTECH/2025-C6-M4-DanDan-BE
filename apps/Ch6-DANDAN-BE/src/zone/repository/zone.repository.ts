import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, Repository } from "typeorm";
import { Zone } from "../entity/zone.entity";

/**
 * 구역 리포지토리
 */
@Injectable()
export class ZoneRepository {
	constructor(
		@InjectRepository(Zone)
		private readonly repo: Repository<Zone>,
	) {}

	/**
	 * 구역 순서로 정렬하여 전체 구역 조회
	 */
	async findAllOrderByZoneOrder(): Promise<Zone[]> {
		return await this.repo.find({
			order: { zoneOrder: "ASC" },
		});
	}

	/**
	 * 구역 ID로 조회
	 */
	async findByZoneId(id: number): Promise<Zone | null> {
		return await this.repo.findOne({
			where: { id },
		});
	}
}

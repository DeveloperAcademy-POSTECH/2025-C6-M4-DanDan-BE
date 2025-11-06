import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PeriodUserMap } from "../entity/period-user-map.entity";

/**
 * 사용자별 정복 지도 리포지토리
 */
@Injectable()
export class PeriodUserMapRepository {
	constructor(
		@InjectRepository(PeriodUserMap)
		private readonly repo: Repository<PeriodUserMap>,
	) {}

	/**
	 * 특정 사용자의 특정 기간 지도 조회
	 */
	async findByPeriodAndUser(
		periodId: string,
		userId: string,
	): Promise<PeriodUserMap | null> {
		return await this.repo.findOne({
			where: { periodId, userId },
			relations: ["period", "user"],
		});
	}

	/**
	 * 특정 기간의 모든 사용자 지도 조회
	 */
	async findAllByPeriod(periodId: string): Promise<PeriodUserMap[]> {
		return await this.repo.find({
			where: { periodId },
			relations: ["period", "user"],
			order: { createdAt: "DESC" },
		});
	}

	/**
	 * 특정 사용자의 모든 지도 조회 (히스토리)
	 */
	async findAllByUser(userId: string): Promise<PeriodUserMap[]> {
		return await this.repo.find({
			where: { userId },
			relations: ["period"],
			order: { createdAt: "DESC" },
		});
	}

	/**
	 * 사용자별 지도 생성
	 */
	async create(data: Partial<PeriodUserMap>): Promise<PeriodUserMap> {
		const entity = this.repo.create(data);
		return await this.repo.save(entity);
	}

	/**
	 * 사용자별 지도 저장
	 */
	async save(periodUserMap: Partial<PeriodUserMap>): Promise<PeriodUserMap> {
		return await this.repo.save(periodUserMap);
	}

	/**
	 * 사용자별 지도 일괄 저장
	 */
	async saveBulk(periodUserMaps: Partial<PeriodUserMap>[]): Promise<void> {
		await this.repo.insert(periodUserMaps);
	}

	/**
	 * 사용자별 지도 삭제 (ID 기준)
	 */
	async delete(id: string): Promise<void> {
		await this.repo.delete({ id });
	}
}

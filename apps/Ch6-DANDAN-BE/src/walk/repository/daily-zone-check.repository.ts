import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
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

	/**
	 * 일일 체크 생성 또는 업데이트 (UPSERT)
	 */
	async upsertDailyCheck(data: {
		userId: string;
		zoneId: number;
		checkDate: Date;
		isCompleted?: boolean;
		isScoreAcquired?: boolean;
	}): Promise<DailyZoneCheck> {
		// 기존 레코드 확인
		const existing = await this.findByUserZoneAndDate(
			data.userId,
			data.zoneId,
			data.checkDate,
		);

		if (existing) {
			// 업데이트
			await this.repo.update(existing.id, {
				isCompleted: data.isCompleted ?? existing.isCompleted,
				isScoreAcquired: data.isScoreAcquired ?? existing.isScoreAcquired,
			});
			// 업데이트된 레코드 반환
			return (await this.findByUserZoneAndDate(
				data.userId,
				data.zoneId,
				data.checkDate,
			)) as DailyZoneCheck;
		}

		// 새 레코드 생성
		const newCheck = this.repo.create({
			...data,
			isCompleted: data.isCompleted ?? false,
			isScoreAcquired: data.isScoreAcquired ?? false,
		});
		return await this.repo.save(newCheck);
	}

	/**
	 * 점수 획득 상태 업데이트
	 */
	async updateScoreAcquired(
		userId: string,
		zoneId: number,
		checkDate: Date,
		isScoreAcquired = true,
	): Promise<void> {
		await this.repo.update({ userId, zoneId, checkDate }, { isScoreAcquired });
	}

	/**
	 * 특정 날짜 이전의 오래된 기록 삭제
	 * (Cron Job에서 주기적으로 실행)
	 * @param beforeDate - 이 날짜 이전 데이터 삭제
	 * @returns 삭제된 레코드 수
	 */
	async deleteOldRecords(beforeDate: Date): Promise<number> {
		const result = await this.repo
			.createQueryBuilder()
			.delete()
			.from(DailyZoneCheck)
			.where("checkDate < :beforeDate", { beforeDate })
			.execute();

		return result.affected || 0;
	}
}

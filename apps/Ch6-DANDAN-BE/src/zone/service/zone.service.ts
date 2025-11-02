import { Injectable } from "@nestjs/common";
import { ZoneRepository } from "../repository/zone.repository";

/**
 * 구역 비즈니스 로직 서비스
 */
@Injectable()
export class ZoneService {
	constructor(private readonly zoneRepository: ZoneRepository) {}

	/**
	 * 전체 구역 목록 조회
	 */
	async getAllZones() {
		// TODO: 구현 예정
		return [];
	}

	/**
	 * 특정 구역 상세 조회
	 */
	async getZoneById(_id: number) {
		// TODO: 구현 예정
		return null;
	}
}

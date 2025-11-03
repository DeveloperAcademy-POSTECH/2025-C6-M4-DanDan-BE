import { Injectable, NotFoundException } from "@nestjs/common";
import { ZoneResponseDto } from "../dto";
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
	async getAllZones(): Promise<ZoneResponseDto[]> {
		const zones = await this.zoneRepository.findAllOrderByZoneOrder();

		return zones.map((zone) => new ZoneResponseDto(zone));
	}

	/**
	 * 특정 구역 상세 조회
	 */
	async getZoneById(id: number): Promise<ZoneResponseDto> {
		const zone = await this.zoneRepository.findByZoneId(id);

		if (!zone) {
			throw new NotFoundException(
				`ID ${id}에 해당하는 구역을 찾을 수 없습니다.`,
			);
		}

		return new ZoneResponseDto(zone);
	}
}

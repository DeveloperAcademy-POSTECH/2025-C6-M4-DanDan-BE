import { Controller, Get, Param } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { ZoneService } from "../service/zone.service";

@ApiTags("구역")
@Controller("zones")
export class ZoneController {
	constructor(private readonly zoneService: ZoneService) {}

	@Get()
	@ApiOperation({ summary: "전체 구역 목록 조회" })
	async getAllZones() {
		// TODO: 구현 예정
		return {
			success: true,
			message: "구역 목록을 조회했습니다",
			data: [],
		};
	}

	@Get(":id")
	@ApiOperation({ summary: "특정 구역 상세 조회" })
	async getZoneById(@Param("id") _id: string) {
		// TODO: 구현 예정
		return {
			success: true,
			message: "구역 정보를 조회했습니다",
			data: null,
		};
	}
}

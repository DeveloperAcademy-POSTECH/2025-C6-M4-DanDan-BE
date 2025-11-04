import { Public } from "@common/decorator";
import {
	ApiErrorResponseData,
	ApiOkResponseData,
} from "@common/decorator/swagger-response.decorator";
import { Controller, Get, Param, ParseIntPipe } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { ZoneResponseDto } from "../dto";
import { ZoneService } from "../service/zone.service";

@ApiTags("구역")
@Controller("zones")
export class ZoneController {
	constructor(private readonly zoneService: ZoneService) {}

	@Get()
	@Public()
	@ApiOperation({
		summary: "전체 구역 목록 조회",
		description:
			"포항 철길숲의 전체 15개 구역 목록을 조회합니다 (인증 불필요).",
	})
	@ApiOkResponseData(
		Array<ZoneResponseDto>,
		"구역 목록 조회 성공 (15개 구역 반환)",
	)
	@ApiErrorResponseData(
		500,
		"서버 오류",
		"INTERNAL_SERVER_ERROR",
		"구역 목록 조회 중 오류가 발생했습니다.",
	)
	async getAllZones(): Promise<ZoneResponseDto[]> {
		return await this.zoneService.getAllZones();
	}

	@Get(":id")
	@Public()
	@ApiOperation({
		summary: "특정 구역 상세 조회",
		description:
			"구역 ID(1~15)로 특정 구역의 상세 정보를 조회합니다 (인증 불필요).",
	})
	@ApiOkResponseData(ZoneResponseDto, "구역 정보 조회 성공")
	@ApiErrorResponseData(
		400,
		"잘못된 요청",
		"VALIDATION_ERROR",
		"구역 ID는 1~15 사이의 정수여야 합니다.",
	)
	@ApiErrorResponseData(
		404,
		"구역을 찾을 수 없음",
		"ZONE_NOT_FOUND",
		"해당 ID의 구역이 존재하지 않습니다.",
	)
	@ApiErrorResponseData(
		500,
		"서버 오류",
		"INTERNAL_SERVER_ERROR",
		"구역 조회 중 오류가 발생했습니다.",
	)
	async getZoneById(
		@Param("id", ParseIntPipe) id: number,
	): Promise<ZoneResponseDto> {
		return await this.zoneService.getZoneById(id);
	}
}

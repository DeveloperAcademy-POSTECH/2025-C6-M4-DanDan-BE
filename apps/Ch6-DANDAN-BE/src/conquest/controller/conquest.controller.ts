import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { ConquestService } from "../service/conquest.service";

@ApiTags("정복전")
@Controller("conquest")
export class ConquestController {
	constructor(private readonly conquestService: ConquestService) {}

	@Get("current-period")
	@ApiOperation({ summary: "현재 진행 중인 정복전 기간 조회" })
	async getCurrentPeriod() {
		// TODO: 구현 예정
		return {
			success: true,
			message: "현재 정복전 기간을 조회했습니다",
			data: null,
		};
	}

	@Get("teams")
	@ApiOperation({ summary: "전체 팀 목록 조회" })
	async getTeams() {
		// TODO: 구현 예정
		return {
			success: true,
			message: "팀 목록을 조회했습니다",
			data: [],
		};
	}
}

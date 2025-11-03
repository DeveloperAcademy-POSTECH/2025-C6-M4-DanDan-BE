import { Controller, Get, Param, ParseIntPipe, Query } from "@nestjs/common";
import {
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiResponse,
	ApiTags,
} from "@nestjs/swagger";
import {
	CurrentPeriodDto,
	CurrentPeriodResponseDto,
	TeamDto,
	TeamResponseDto,
	ZoneConquestStatusResponseDto,
	ZoneDetailStatusResponseDto,
} from "../dto";
import { ConquestService } from "../service/conquest.service";

@ApiTags("정복전")
@Controller("conquest")
export class ConquestController {
	constructor(private readonly conquestService: ConquestService) {}

	@Get("current-period")
	@ApiOperation({
		summary: "현재 진행 중인 정복전 기간 조회",
		description: "현재 활성화된 정복전 기간의 정보를 조회합니다.",
	})
	@ApiResponse({
		status: 200,
		description: "현재 정복전 기간 조회 성공",
		type: CurrentPeriodResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: "현재 진행 중인 정복전 기간을 찾을 수 없습니다",
	})
	async getCurrentPeriod(): Promise<CurrentPeriodResponseDto> {
		const period = await this.conquestService.getCurrentPeriod();

		const data: CurrentPeriodDto = {
			periodId: period.id,
			weekIndex: period.weekIndex,
			startDate: period.startDate.toISOString(),
			endDate: period.endDate.toISOString(),
			status: period.status,
			winningTeamId: period.winningTeamId,
		};

		return new CurrentPeriodResponseDto(data);
	}

	@Get("teams")
	@ApiOperation({
		summary: "전체 팀 목록 조회",
		description: "정복전에 참여 가능한 모든 팀의 목록을 조회합니다.",
	})
	@ApiResponse({
		status: 200,
		description: "팀 목록 조회 성공",
		type: TeamResponseDto,
	})
	async getTeams(): Promise<TeamResponseDto> {
		const teams = await this.conquestService.getAllTeams();

		const data: TeamDto[] = teams.map((team) => ({
			id: team.id,
			teamName: team.teamName,
			teamColor: team.teamColor,
			description: team.description,
		}));

		return new TeamResponseDto(data);
	}

	@Get("zones/status")
	@ApiOperation({
		summary: "전체 구역 정복 상태 조회",
		description:
			"지도 렌더링을 위해 모든 구역의 정복 상태를 조회합니다. 각 구역의 선두 팀과 팀별 점수를 포함합니다.",
	})
	@ApiQuery({
		name: "periodId",
		required: false,
		description: "정복전 기간 ID (미제공 시 현재 기간)",
	})
	@ApiResponse({
		status: 200,
		description: "구역 정복 상태 조회 성공",
		type: ZoneConquestStatusResponseDto,
	})
	async getZonesConquestStatus(
		@Query("periodId") periodId?: string,
	): Promise<ZoneConquestStatusResponseDto> {
		// periodId가 없으면 현재 Period 사용
		const targetPeriodId =
			periodId || (await this.conquestService.getCurrentPeriod()).id;

		const zones =
			await this.conquestService.getZonesConquestStatus(targetPeriodId);

		return new ZoneConquestStatusResponseDto(targetPeriodId, zones);
	}

	@Get("zones/:zoneId/status")
	@ApiOperation({
		summary: "특정 구역의 상세 정복 상태 조회",
		description:
			"특정 구역의 상세 정보와 정복 상태를 조회합니다. 구역 정보, 선두 팀, 팀별 점수를 포함합니다.",
	})
	@ApiParam({
		name: "zoneId",
		description: "구역 ID (1~15)",
		example: 1,
	})
	@ApiQuery({
		name: "periodId",
		required: false,
		description: "정복전 기간 ID (미제공 시 현재 기간)",
	})
	@ApiResponse({
		status: 200,
		description: "구역 상세 정보 조회 성공",
		type: ZoneDetailStatusResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: "구역을 찾을 수 없습니다",
	})
	async getZoneConquestDetail(
		@Param("zoneId", ParseIntPipe) zoneId: number,
		@Query("periodId") periodId?: string,
	): Promise<ZoneDetailStatusResponseDto> {
		// periodId가 없으면 현재 Period 사용
		const targetPeriodId =
			periodId || (await this.conquestService.getCurrentPeriod()).id;

		const zoneDetail = await this.conquestService.getZoneConquestDetail(
			targetPeriodId,
			zoneId,
		);

		return new ZoneDetailStatusResponseDto(zoneDetail);
	}
}

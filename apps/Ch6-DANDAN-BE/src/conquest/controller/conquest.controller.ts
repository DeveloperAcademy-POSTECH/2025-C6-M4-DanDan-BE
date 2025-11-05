import {
	ApiErrorResponseData,
	ApiOkResponseData,
	CurrentUser,
	Public,
} from "@common/decorator";
import {
	Controller,
	Get,
	NotFoundException,
	Param,
	ParseIntPipe,
	Query,
} from "@nestjs/common";
import {
	ApiBearerAuth,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiTags,
} from "@nestjs/swagger";
import {
	ConquestHistoryResponseDto,
	CurrentPeriodResponseDto,
	MyMapResponseDto,
	MyRankResponseDto,
	OverallRankingResponseDto,
	TeamDto,
	TeamRankingResponseDto,
	TeamResponseDto,
	TeamStatsResponseDto,
	ZoneConquestStatusResponseDto,
	ZoneDetailResponseDto,
} from "../dto";
import { ConquestService } from "../service/conquest.service";

// todo: 전반적으로 확인했을 때, 불필요해보이는 값들도 있는 거 같음. 추후에 수정하기
// todo: 점수를 얻지 않은 경우의 팀, 개인도 디폴트 점수 0을 넣어둬야할 필요가 있어보임

@ApiTags("정복전")
@ApiBearerAuth("access-token")
@Controller("conquest")
export class ConquestController {
	constructor(private readonly conquestService: ConquestService) {}

	@Get("current-period")
	@Public()
	@ApiOperation({
		summary: "현재 진행 중인 정복전 기간 조회",
		description: "현재 활성화된 정복전 기간의 정보를 조회합니다.",
	})
	@ApiOkResponseData(CurrentPeriodResponseDto, "현재 정복전 기간 조회 성공")
	@ApiErrorResponseData(404, "현재 진행 중인 정복전 기간을 찾을 수 없습니다")
	async getCurrentPeriod(): Promise<CurrentPeriodResponseDto> {
		const period = await this.conquestService.getCurrentPeriod();

		return new CurrentPeriodResponseDto({
			periodId: period.id,
			weekIndex: period.weekIndex,
			startDate: period.startDate.toISOString(),
			endDate: period.endDate.toISOString(),
			status: period.status,
			winningTeamId: period.winningTeamId,
		});
	}

	@Get("teams")
	@Public()
	@ApiOperation({
		summary: "전체 팀 목록 조회",
		description: "정복전에 참여 가능한 모든 팀의 목록을 조회합니다.",
	})
	@ApiOkResponseData(TeamResponseDto, "팀 목록 조회 성공")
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

	@Get("teams/:teamId/stats")
	@Public()
	@ApiOperation({
		summary: "팀 통계 조회",
		description:
			"특정 팀의 통계를 조회합니다. 팀 멤버 수, 총점, 평균 점수, 점령 구역 수를 포함합니다.",
	})
	@ApiParam({
		name: "teamId",
		description: "팀 ID",
		example: "550e8400-e29b-41d4-a716-446655440000",
	})
	@ApiQuery({
		name: "periodId",
		required: false,
		description: "정복전 기간 ID (미제공 시 현재 기간)",
	})
	@ApiOkResponseData(TeamStatsResponseDto, "팀 통계 조회 성공")
	@ApiErrorResponseData(404, "팀을 찾을 수 없습니다")
	async getTeamStats(
		@Param("teamId") teamId: string,
		@Query("periodId") periodId?: string,
	): Promise<TeamStatsResponseDto> {
		// periodId가 없으면 현재 Period 사용
		const targetPeriodId =
			periodId || (await this.conquestService.getCurrentPeriod()).id;

		return await this.conquestService.getTeamStats(targetPeriodId, teamId);
	}

	// todo: "teamScores" 항목에 어떤 유저도 점수를 얻은 게 없으면 리스트에 존재하지 않음. 프론트 편의를 위해서 팀은 계속 보여주는 것도 고려하기
	@Get("zones/status")
	@Public()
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
	@ApiOkResponseData(ZoneConquestStatusResponseDto, "구역 정복 상태 조회 성공")
	async getZonesConquestStatus(
		@Query("periodId") periodId?: string,
	): Promise<ZoneConquestStatusResponseDto> {
		// periodId가 없으면 현재 Period 사용
		const targetPeriodId =
			periodId || (await this.conquestService.getCurrentPeriod()).id;

		const zones =
			await this.conquestService.getZonesConquestStatus(targetPeriodId);

		return new ZoneConquestStatusResponseDto({
			periodId,
			zones,
		});
	}

	@Get("zones/:zoneId/status")
	@Public()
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
	@ApiOkResponseData(ZoneDetailResponseDto, "구역 상세 정보 조회 성공")
	@ApiErrorResponseData(404, "구역을 찾을 수 없습니다")
	async getZoneConquestDetail(
		@Param("zoneId", ParseIntPipe) zoneId: number,
		@Query("periodId") periodId?: string,
	): Promise<ZoneDetailResponseDto> {
		// periodId가 없으면 현재 Period 사용
		const targetPeriodId =
			periodId || (await this.conquestService.getCurrentPeriod()).id;

		const zoneDetail = await this.conquestService.getZoneConquestDetail(
			targetPeriodId,
			zoneId,
		);

		return new ZoneDetailResponseDto(zoneDetail);
	}

	// todo: 점수가 같은 유저의 경우 랭킹을 보여주는 방식에 대해서 고민하기 (현재는 점수가 같은 사람들이 나열될 때, 나열순으로 랭킹이 다르게 나열됨)
	@Get("rankings/team")
	@Public()
	@ApiOperation({
		summary: "팀 랭킹 조회",
		description: "특정 팀의 랭킹을 조회합니다. 상위 100명까지 제공됩니다.",
	})
	@ApiQuery({
		name: "periodId",
		required: false,
		description: "정복전 기간 ID (미제공 시 현재 기간)",
	})
	@ApiQuery({
		name: "teamId",
		required: true,
		description: "팀 ID",
		example: "550e8400-e29b-41d4-a716-446655440000",
	})
	@ApiOkResponseData(TeamRankingResponseDto, "팀 랭킹 조회 성공")
	@ApiErrorResponseData(404, "팀을 찾을 수 없습니다")
	async getTeamRanking(
		@Query("periodId") periodId?: string,
		@Query("teamId") teamId?: string,
	): Promise<TeamRankingResponseDto> {
		if (!teamId) {
			throw new NotFoundException("teamId는 필수입니다.");
		}

		// periodId가 없으면 현재 Period 사용
		const targetPeriodId =
			periodId || (await this.conquestService.getCurrentPeriod()).id;

		return await this.conquestService.getTeamRanking(targetPeriodId, teamId);
	}

	@Get("rankings/overall")
	@Public()
	@ApiOperation({
		summary: "전체 랭킹 조회",
		description: "전체 사용자의 랭킹을 조회합니다. 상위 100명까지 제공됩니다.",
	})
	@ApiQuery({
		name: "periodId",
		required: false,
		description: "정복전 기간 ID (미제공 시 현재 기간)",
	})
	@ApiOkResponseData(OverallRankingResponseDto, "전체 랭킹 조회 성공")
	async getOverallRanking(
		@Query("periodId") periodId?: string,
	): Promise<OverallRankingResponseDto> {
		// periodId가 없으면 현재 Period 사용
		const targetPeriodId =
			periodId || (await this.conquestService.getCurrentPeriod()).id;

		return await this.conquestService.getOverallRanking(targetPeriodId);
	}

	@Get("rankings/my-rank")
	@ApiOperation({
		summary: "내 순위 조회",
		description:
			"현재 사용자의 팀 내 순위와 전체 순위를 조회합니다. (인증 필요)",
	})
	@ApiQuery({
		name: "periodId",
		required: false,
		description: "정복전 기간 ID (미제공 시 현재 기간)",
	})
	@ApiOkResponseData(MyRankResponseDto, "내 순위 조회 성공")
	@ApiErrorResponseData(401, "인증이 필요합니다")
	@ApiErrorResponseData(404, "사용자의 정복전 기간 정보를 찾을 수 없습니다")
	async getMyRank(
		@CurrentUser() user: { id: string },
		@Query("periodId") periodId?: string,
	): Promise<MyRankResponseDto> {
		// periodId가 없으면 현재 Period 사용
		const targetPeriodId =
			periodId || (await this.conquestService.getCurrentPeriod()).id;

		return await this.conquestService.getMyRank(user.id, targetPeriodId);
	}

	@Get("users/:userId/history")
	@Public()
	@ApiOperation({
		summary: "사용자 정복전 히스토리 조회",
		description:
			"특정 사용자의 정복전 히스토리를 조회합니다. 현재 진행 중인 기간과 과거 기간들의 기록을 포함합니다.",
	})
	@ApiParam({
		name: "userId",
		description: "사용자 ID",
		example: "550e8400-e29b-41d4-a716-446655440000",
	})
	@ApiOkResponseData(ConquestHistoryResponseDto, "히스토리 조회 성공")
	@ApiErrorResponseData(404, "사용자를 찾을 수 없습니다")
	async getUserConquestHistory(
		@Param("userId") userId: string,
	): Promise<ConquestHistoryResponseDto> {
		return await this.conquestService.getUserConquestHistory(userId);
	}

	@Get("my-map")
	@ApiOperation({
		summary: "내 정복 지도 조회",
		description: "특정 기간의 내 정복 지도 이미지를 조회합니다. (인증 필요)",
	})
	@ApiQuery({
		name: "periodId",
		required: false,
		description: "정복전 기간 ID (미제공 시 현재 기간)",
	})
	@ApiOkResponseData(MyMapResponseDto, "지도 조회 성공")
	@ApiErrorResponseData(401, "인증이 필요합니다")
	@ApiErrorResponseData(404, "해당 기간의 지도 이미지를 찾을 수 없습니다")
	async getMyMap(
		@CurrentUser() user: { id: string },
		@Query("periodId") periodId?: string,
	): Promise<MyMapResponseDto> {
		// periodId가 없으면 현재 Period 사용
		const targetPeriodId =
			periodId || (await this.conquestService.getCurrentPeriod()).id;

		return await this.conquestService.getMyMap(user.id, targetPeriodId);
	}
}

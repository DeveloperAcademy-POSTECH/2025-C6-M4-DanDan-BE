import {
	ApiErrorResponseData,
	ApiOkResponseArray,
	ApiOkResponseData,
	ApiOkResponsePaginated,
	CurrentUser,
	Public,
} from "@common/decorator";
import { PaginationResponseDto } from "@common/dto";
import {
	BadRequestException,
	Controller,
	DefaultValuePipe,
	FileTypeValidator,
	Get,
	MaxFileSizeValidator,
	Param,
	ParseFilePipe,
	ParseIntPipe,
	Post,
	Query,
	UploadedFile,
	UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
	ApiBearerAuth,
	ApiBody,
	ApiConsumes,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiTags,
} from "@nestjs/swagger";
import {
	CurrentPeriodResponseDto,
	HistoryResponseDto,
	MainMapViewResponseDto,
	MyMapResponseDto,
	MyRankResponseDto,
	OverallRankingResponseDto,
	PeriodResultResponseDto,
	RankingEntryDto,
	SimpleZoneStatusDto,
	TeamDto,
	TeamResponseDto,
	TeamStatsResponseDto,
	TeamsRankingResponseDto,
	UploadMapResponseDto,
	UserZoneScoresResponseDto,
	ZoneDetailResponseDto,
	ZoneStatusDto,
} from "../dto";
import { ConquestService } from "../service/conquest.service";

@ApiTags("정복전")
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

	@Get("periods/latest-completed/results")
	@Public()
	@ApiOperation({
		summary: "직전 완료 게임주기 결과 조회",
		description:
			"가장 최근에 완료된 게임 주기의 결과를 조회합니다. 승리 팀, 점령 구역 수, 상위 15명 기여자 정보를 포함합니다.",
	})
	@ApiOkResponseData(
		PeriodResultResponseDto,
		"직전 완료 게임주기 결과 조회 성공",
	)
	@ApiErrorResponseData(404, "완료된 정복전 기간을 찾을 수 없습니다")
	async getLatestCompletedPeriodResult(): Promise<PeriodResultResponseDto> {
		return await this.conquestService.getLatestCompletedPeriodResult();
	}

	@Get("periods/:periodId/results")
	@Public()
	@ApiOperation({
		summary: "게임 주기 결과 조회",
		description:
			"완료된 게임 주기의 결과를 조회합니다. 승리 팀, 점령 구역 수, 상위 15명 기여자 정보를 포함합니다.",
	})
	@ApiParam({
		name: "periodId",
		description: "조회할 정복전 주기 ID (UUID)",
		example: "550e8400-e29b-41d4-a716-446655440000",
	})
	@ApiOkResponseData(PeriodResultResponseDto, "게임 주기 결과 조회 성공")
	@ApiErrorResponseData(404, "존재하지 않는 정복전 주기입니다")
	@ApiErrorResponseData(
		400,
		"완료되지 않은 주기입니다. 주기가 종료된 후 결과를 조회할 수 있습니다.",
	)
	async getPeriodResult(
		@Param("periodId") periodId: string,
	): Promise<PeriodResultResponseDto> {
		return await this.conquestService.getPeriodResult(periodId);
	}

	@Get("main-map")
	@ApiBearerAuth("access-token")
	@ApiOperation({
		summary: "메인 맵뷰 정보 조회",
		description:
			"메인 맵 화면에 필요한 정보를 조회합니다. 팀별 점령 구역 수, 사용자 오늘 획득 점수, 정복전 시작/종료 날짜를 포함합니다.",
	})
	@ApiOkResponseData(MainMapViewResponseDto, "메인 맵뷰 정보 조회 성공")
	@ApiErrorResponseData(404, "현재 진행 중인 정복전 기간을 찾을 수 없습니다")
	async getMainMapView(
		@CurrentUser() user: { id: string },
	): Promise<MainMapViewResponseDto> {
		return await this.conquestService.getMainMapView(user.id);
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

	@Get("zones/status")
	@Public()
	@ApiOperation({
		summary: "전체 구역 정복 상태 조회 (간소화)",
		description:
			"지도 렌더링을 위해 모든 구역의 정복 상태를 조회합니다. 구역 ID와 선두 팀 이름만 반환합니다.",
	})
	@ApiQuery({
		name: "periodId",
		required: false,
		description: "정복전 기간 ID (미제공 시 현재 기간)",
	})
	@ApiOkResponseArray(SimpleZoneStatusDto, "구역 정복 상태 조회 성공")
	async getZonesConquestStatus(
		@Query("periodId") periodId?: string,
	): Promise<SimpleZoneStatusDto[]> {
		// periodId가 없으면 현재 Period 사용
		const targetPeriodId =
			periodId || (await this.conquestService.getCurrentPeriod()).id;

		// 간소화된 응답 직접 반환 (성능 최적화)
		return await this.conquestService.getSimpleZonesConquestStatus(
			targetPeriodId,
		);
	}

	@Get("zones/status-detail")
	@Public()
	@ApiOperation({
		summary: "전체 구역 정복 상태 상세 조회",
		description:
			"모든 구역의 상세 정복 상태를 한 번에 조회합니다. 구역 ID, 선두 팀 정보, 팀별 점수를 포함합니다.",
	})
	@ApiQuery({
		name: "periodId",
		required: false,
		description: "정복전 기간 ID (미제공 시 현재 기간)",
	})
	@ApiOkResponseArray(ZoneStatusDto, "전체 구역 상세 정보 조회 성공")
	async getZonesConquestStatusDetail(
		@Query("periodId") periodId?: string,
	): Promise<ZoneStatusDto[]> {
		// 1. periodId가 없으면 현재 Period 사용
		const targetPeriodId =
			periodId || (await this.conquestService.getCurrentPeriod()).id;

		// 2. 전체 구역 상태 조회 (상세 정보 포함)
		const zones =
			await this.conquestService.getZonesConquestStatus(targetPeriodId);

		// 3. 각 구역의 teamScores를 팀 이름 순으로 정렬
		for (const zone of zones) {
			zone.teamScores.sort((a, b) => a.teamName.localeCompare(b.teamName));
		}

		return zones;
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

	@Get("rankings")
	@ApiBearerAuth("access-token")
	@ApiOperation({
		summary: "통합 랭킹 조회 (팀 랭킹 or 전체 랭킹)",
		description: `
     - type=team: 로그인한 유저가 속한 팀의 랭킹 조회 (teamId 자동 감지)
     - type=overall: 전체 랭킹 조회 (모든 팀 통합)
     - periodId 생략 시 현재 활성 기간 기준
     - 랭킹 정렬: totalScore 높은 순 → 동점 시 firstAcquiredAt 빠른 순
     - 페이지네이션: 기본 40명/페이지, 최대 100명/페이지
    `,
	})
	@ApiQuery({
		name: "type",
		enum: ["team", "overall"],
		required: true,
		description: "랭킹 타입 (team: 내 팀 랭킹, overall: 전체 랭킹)",
	})
	@ApiQuery({
		name: "periodId",
		required: false,
		description: "정복전 기간 ID (미제공 시 현재 기간)",
	})
	@ApiQuery({
		name: "page",
		required: false,
		type: Number,
		description: "페이지 번호 (기본값: 1)",
		example: 1,
	})
	@ApiQuery({
		name: "limit",
		required: false,
		type: Number,
		description: "페이지당 항목 수 (기본값: 40, 최대: 100)",
		example: 40,
	})
	@ApiOkResponsePaginated(RankingEntryDto, "랭킹 조회 성공")
	@ApiErrorResponseData(
		400,
		"잘못된 type 파라미터",
		"INVALID_TYPE",
		"type은 'team' 또는 'overall'이어야 합니다.",
	)
	@ApiErrorResponseData(
		404,
		"팀 배정 정보 없음",
		"TEAM_ASSIGNMENT_NOT_FOUND",
		"현재 기간에 팀 배정 정보가 없습니다.",
	)
	async getRankings(
		@CurrentUser() user: { id: string },
		@Query("type") type: string,
		@Query("periodId") periodId?: string,
		@Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number = 1,
		@Query("limit", new DefaultValuePipe(40), ParseIntPipe) limit: number = 40,
	): Promise<PaginationResponseDto<RankingEntryDto>> {
		// 1. type 파라미터 검증
		if (type !== "team" && type !== "overall") {
			throw new BadRequestException(
				"type은 'team' 또는 'overall'이어야 합니다.",
			);
		}

		// 2. periodId 처리 (생략 시 현재 활성 기간)
		const targetPeriodId =
			periodId || (await this.conquestService.getCurrentPeriod()).id;

		// 3. type에 따라 분기 처리
		if (type === "team") {
			// 내 팀 랭킹 조회 (유저 팀 자동 감지)
			return await this.conquestService.getMyTeamRanking(
				user.id,
				targetPeriodId,
				page,
				limit,
			);
		}
		// type === "overall"
		return await this.conquestService.getOverallRanking(
			targetPeriodId,
			page,
			limit,
		);
	}

	@Get("rankings/teams")
	@Public()
	@ApiOperation({
		summary: "팀 간 랭킹 조회 (점령 구역 수 기준)",
		description:
			"각 팀이 점령한 구역 수를 기준으로 팀 간 랭킹을 조회합니다. 점령 구역 수 내림차순 정렬됩니다.",
	})
	@ApiQuery({
		name: "periodId",
		required: false,
		description: "정복전 기간 ID (미제공 시 현재 기간)",
	})
	@ApiOkResponseData(TeamsRankingResponseDto, "팀 간 랭킹 조회 성공")
	async getTeamsRanking(
		@Query("periodId") periodId?: string,
	): Promise<TeamsRankingResponseDto> {
		// periodId가 없으면 현재 Period 사용
		const targetPeriodId =
			periodId || (await this.conquestService.getCurrentPeriod()).id;

		const rankings = await this.conquestService.getTeamsRanking(targetPeriodId);

		return new TeamsRankingResponseDto({
			periodId: targetPeriodId,
			rankings,
		});
	}

	// TODO: 추후에 제거될 예정
	@Get("rankings/overall")
	@Public()
	@ApiOperation({
		summary: "전체 랭킹 조회",
		description: "전체 사용자의 랭킹을 조회합니다. 상위 100명까지 제공됩니다.",
		deprecated: true,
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

		// 페이지네이션된 서비스 호출 (첫 페이지 100개)
		const paginatedResult = await this.conquestService.getOverallRanking(
			targetPeriodId,
			1,
			100,
		);

		// RankingEntryDto가 이미 올바른 형식이므로 직접 사용
		return new OverallRankingResponseDto({
			periodId: targetPeriodId,
			rankings: paginatedResult.data,
		});
	}

	@Get("rankings/my-rank")
	@ApiBearerAuth("access-token")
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

	@Get("users/history")
	@ApiBearerAuth("access-token")
	@ApiOperation({
		summary: "사용자 시즌 히스토리 조회 (페이지네이션)",
		description: `
      특정 사용자의 시즌 히스토리를 조회합니다.
      - 현재 진행 중인 주차 정보 (currentWeek): userWeekScore, ranking, weekIndex, startDate, endDate, userTeam
      - 과거 주차 히스토리 (pastWeeks): 페이지네이션 적용, 최신순 정렬
      - 현재 진행 중인 기간이 없으면 currentWeek는 null
    `,
	})
	@ApiQuery({
		name: "page",
		required: false,
		type: Number,
		description: "페이지 번호 (기본값: 1)",
		example: 1,
	})
	@ApiQuery({
		name: "limit",
		required: false,
		type: Number,
		description: "페이지당 항목 수 (기본값: 10, 최대: 50)",
		example: 10,
	})
	@ApiOkResponseData(HistoryResponseDto, "히스토리 조회 성공")
	@ApiErrorResponseData(
		400,
		"잘못된 요청",
		"INVALID_LIMIT",
		"limit는 1-50 사이여야 합니다.",
	)
	// todo : 현재 진행중인 지도 상황 이미지 추가하기
	async getUserConquestHistory(
		@CurrentUser() user: { id: string },
		@Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number = 1,
		@Query("limit", new DefaultValuePipe(10), ParseIntPipe) limit: number = 10,
	): Promise<HistoryResponseDto> {
		// limit 검증 (최대 50)
		if (limit > 50) {
			throw new BadRequestException("limit는 1-50 사이여야 합니다.");
		}
		if (page < 1) {
			throw new BadRequestException("page는 1 이상이어야 합니다.");
		}

		return await this.conquestService.getUserConquestHistory(
			user.id,
			page,
			limit,
		);
	}

	@Get("users/zone-scores")
	@ApiBearerAuth("access-token")
	@ApiOperation({
		summary: "사용자 구역별 점수 조회",
		description:
			"특정 정복전 기간에서 사용자가 각 구역에서 획득한 점수를 조회합니다. " +
			"전체 15개 구역에 대한 점수를 반환하며, 점수가 없는 구역은 0으로 표시됩니다.",
	})
	@ApiQuery({
		name: "periodId",
		required: false,
		description: "정복전 기간 ID (미제공 시 현재 기간)",
	})
	@ApiOkResponseData(UserZoneScoresResponseDto, "구역별 점수 조회 성공")
	@ApiErrorResponseData(401, "인증이 필요합니다")
	@ApiErrorResponseData(404, "정복전 기간을 찾을 수 없습니다")
	async getUserZoneScores(
		@CurrentUser() user: { id: string },
		@Query("periodId") periodId?: string,
	): Promise<UserZoneScoresResponseDto> {
		const zoneScores = await this.conquestService.getUserZoneScores(
			user.id,
			periodId,
		);

		return new UserZoneScoresResponseDto(zoneScores);
	}

	@Get("my-map")
	@ApiBearerAuth("access-token")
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

	@Post("periods/:periodId/map")
	@ApiBearerAuth("access-token")
	@UseInterceptors(FileInterceptor("mapImage"))
	@ApiConsumes("multipart/form-data")
	@ApiOperation({
		summary: "내 정복 지도 업로드",
		description:
			"주기 종료 후 사용자의 정복 지도 이미지를 업로드합니다. " +
			"기존 지도가 있으면 덮어씁니다. (인증 필요)",
	})
	@ApiParam({
		name: "periodId",
		description: "정복전 기간 ID",
		type: String,
		example: "123e4567-e89b-12d3-a456-426614174001",
	})
	@ApiBody({
		schema: {
			type: "object",
			properties: {
				mapImage: {
					type: "string",
					format: "binary",
					description: "지도 이미지 파일 (PNG, JPG, JPEG)",
				},
			},
			required: ["mapImage"],
		},
	})
	@ApiOkResponseData(UploadMapResponseDto, "지도 업로드 성공")
	@ApiErrorResponseData(401, "인증이 필요합니다")
	@ApiErrorResponseData(404, "정복전 기간을 찾을 수 없습니다")
	@ApiErrorResponseData(400, "해당 주기에 참여하지 않은 사용자입니다")
	async uploadMyMap(
		@CurrentUser() user: { id: string },
		@Param("periodId") periodId: string,
		@UploadedFile(
			new ParseFilePipe({
				validators: [
					new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10MB
					new FileTypeValidator({
						fileType: /(image\/png|image\/jpeg|image\/jpg)/,
					}),
				],
			}),
		)
		file: Express.Multer.File,
	): Promise<UploadMapResponseDto> {
		return await this.conquestService.uploadMyMap(user.id, periodId, file);
	}
}

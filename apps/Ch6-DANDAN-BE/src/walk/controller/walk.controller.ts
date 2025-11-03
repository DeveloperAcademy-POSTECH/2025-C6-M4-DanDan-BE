import { CurrentUser } from "@common/decorator/current-user.decorator";
import {
	ApiErrorResponseData,
	ApiOkResponseData,
} from "@common/decorator/swagger-response.decorator";
import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	Post,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
	AcquireScoreDto,
	AcquireScoreResponseDto,
	CompleteWalkDto,
	DailyCheckResponseDto,
	WalkCompletionResponseDto,
} from "../dto";
import { WalkService } from "../service/walk.service";

@ApiTags("산책")
@ApiBearerAuth("access-token")
@Controller("walks")
export class WalkController {
	constructor(private readonly walkService: WalkService) {}

	@Post("complete")
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: "산책 완료 기록",
		description:
			"프론트엔드에서 산책 완료 검증 후 호출합니다. 구역 ID만 전달하여 산책 완료를 기록합니다.",
	})
	@ApiOkResponseData(
		WalkCompletionResponseDto,
		"산책 완료 성공 (점수 획득 가능)",
	)
	@ApiErrorResponseData(
		400,
		"잘못된 요청",
		"VALIDATION_ERROR",
		"구역 ID가 유효하지 않습니다.",
	)
	@ApiErrorResponseData(
		404,
		"구역을 찾을 수 없음",
		"ZONE_NOT_FOUND",
		"해당 ID의 구역이 존재하지 않습니다.",
	)
	@ApiErrorResponseData(
		409,
		"중복 완료",
		"DUPLICATE_WALK",
		"오늘 이미 해당 구역의 산책을 완료했습니다.",
	)
	async completeWalk(
		@CurrentUser() user: { id: string; name: string },
		@Body() dto: CompleteWalkDto,
	): Promise<WalkCompletionResponseDto> {
		return await this.walkService.completeWalk(user.id, dto);
	}

	@Get("daily-check")
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: "오늘의 산책 체크 상태 조회",
		description:
			"오늘 날짜 기준으로 15개 구역 각각의 완료/점수획득 상태와 통계를 조회합니다.",
	})
	@ApiOkResponseData(
		DailyCheckResponseDto,
		"일일 체크 상태 조회 성공 (15개 구역 정보)",
	)
	@ApiErrorResponseData(
		500,
		"서버 오류",
		"INTERNAL_SERVER_ERROR",
		"체크 상태 조회 중 오류가 발생했습니다.",
	)
	async getDailyCheck(
		@CurrentUser() user: { id: string },
	): Promise<DailyCheckResponseDto> {
		return await this.walkService.getDailyCheck(user.id);
	}

	@Post("score/acquire")
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		summary: "점수 획득",
		description:
			"오늘 완료한 구역의 점수를 획득합니다. 구역 ID만 전달하면 오늘의 산책 기록을 자동으로 찾아 점수를 부여합니다. 트랜잭션으로 처리되며, 팀 점수와 개인 점수가 모두 업데이트됩니다.",
	})
	@ApiOkResponseData(
		AcquireScoreResponseDto,
		"점수 획득 성공 (총 점수 및 순위 반환)",
	)
	@ApiErrorResponseData(
		400,
		"잘못된 요청",
		"VALIDATION_ERROR",
		"구역 ID가 유효하지 않습니다.",
	)
	@ApiErrorResponseData(
		404,
		"산책 기록을 찾을 수 없음",
		"WALK_NOT_FOUND",
		"오늘 해당 구역의 산책 기록을 찾을 수 없습니다. 먼저 산책을 완료해주세요.",
	)
	@ApiErrorResponseData(
		409,
		"중복 획득",
		"SCORE_ALREADY_ACQUIRED",
		"이미 점수를 획득한 산책입니다.",
	)
	async acquireScore(
		@CurrentUser() user: { id: string },
		@Body() dto: AcquireScoreDto,
	): Promise<AcquireScoreResponseDto> {
		return await this.walkService.acquireScore(user.id, dto);
	}
}

import { Public } from "@common/decorator";
import { Controller, Get, Query } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { AnalyticsService } from "./analytics.service";
import {
	AnalyticsQueryDto,
	DateRangeQueryDto,
	RetentionQueryDto,
} from "./dto/analytics-query.dto";
import {
	ChurnAnalysisResponseDto,
	GameBalanceResponseDto,
	ScoreDistributionResponseDto,
	TimeRangeAnalysisResponseDto,
	UserBehaviorResponseDto,
	UserEngagementResponseDto,
} from "./dto/analytics-response.dto";

/**
 * Analytics Controller
 * 유저 테스트 통계 데이터 조회 API
 */
@ApiTags("Analytics")
@Controller("analytics")
@Public()
export class AnalyticsController {
	constructor(private readonly analyticsService: AnalyticsService) {}

	// ============================================
	// 1. 사용자 참여도 및 리텐션 지표
	// ============================================

	@Get("engagement")
	@ApiOperation({
		summary: "사용자 참여도 통합 조회",
		description:
			"일일 활성 사용자, 리텐션율, 연속 참여일, 소속별 활동 통계를 통합 조회합니다.",
	})
	@ApiResponse({
		status: 200,
		description: "사용자 참여도 통계",
		type: UserEngagementResponseDto,
	})
	async getUserEngagement(
		@Query() query: RetentionQueryDto,
	): Promise<UserEngagementResponseDto> {
		const [dailyActiveUsers, retentionRate, userStreaks] = await Promise.all([
			this.analyticsService.getDailyActiveUsers(query.periodId),
			this.analyticsService.getRetentionRate(query.periodId, query.day),
			this.analyticsService.getUserStreaks(query.periodId),
		]);

		return {
			dailyActiveUsers,
			retentionRate,
			userStreaks,
		};
	}

	// ============================================
	// 2. 게임 밸런스 지표
	// ============================================

	@Get("game-balance")
	@ApiOperation({
		summary: "게임 밸런스 통합 조회",
		description:
			"팀별 활성 유저 분포, 구역별 경쟁 강도, 구역 점령 상태를 통합 조회합니다.",
	})
	@ApiResponse({
		status: 200,
		description: "게임 밸런스 통계",
		type: GameBalanceResponseDto,
	})
	async getGameBalance(
		@Query() query: AnalyticsQueryDto,
	): Promise<GameBalanceResponseDto> {
		const [teamBalance, zoneCompetition, zoneConquestStatus] =
			await Promise.all([
				this.analyticsService.getTeamBalance(query.periodId),
				this.analyticsService.getZoneCompetition(query.periodId),
				this.analyticsService.getZoneConquestStatus(query.periodId),
			]);

		return {
			teamBalance,
			zoneCompetition,
			zoneConquestStatus,
		};
	}

	// ============================================
	// 3. 사용자 행동 패턴
	// ============================================

	@Get("user-behavior")
	@ApiOperation({
		summary: "사용자 행동 패턴 통합 조회",
		description:
			"시간대별/요일별 활동 분포, 구역별 인기도, 완료 순서 패턴, 평균 세션, 완료율을 통합 조회합니다.",
	})
	@ApiResponse({
		status: 200,
		description: "사용자 행동 패턴 통계",
		type: UserBehaviorResponseDto,
	})
	async getUserBehavior(
		@Query() query: AnalyticsQueryDto,
	): Promise<UserBehaviorResponseDto> {
		const [
			hourlyActivity,
			weeklyActivity,
			zonePopularity,
			zoneSequencePattern,
			sequentialCompletionRate,
			avgZonesPerSession,
			userCompletionRate,
		] = await Promise.all([
			this.analyticsService.getHourlyActivity(query.periodId),
			this.analyticsService.getWeeklyActivity(query.periodId),
			this.analyticsService.getZonePopularity(query.periodId),
			this.analyticsService.getZoneSequencePattern(query.periodId),
			this.analyticsService.getSequentialCompletionRate(query.periodId),
			this.analyticsService.getAvgZonesPerSession(query.periodId),
			this.analyticsService.getUserCompletionRate(query.periodId),
		]);

		return {
			hourlyActivity,
			weeklyActivity,
			zonePopularity,
			zoneSequencePattern,
			sequentialCompletionRate,
			avgZonesPerSession,
			userCompletionRate,
		};
	}

	// ============================================
	// 4. 점수 및 성과 분포
	// ============================================

	@Get("score-distribution")
	@ApiOperation({
		summary: "점수 분포 통합 조회",
		description:
			"점수 분포 히스토그램, 기술 통계, 상위 기여자, 첫 점수 획득 시간을 통합 조회합니다.",
	})
	@ApiResponse({
		status: 200,
		description: "점수 분포 통계",
		type: ScoreDistributionResponseDto,
	})
	async getScoreDistribution(
		@Query() query: AnalyticsQueryDto,
	): Promise<ScoreDistributionResponseDto> {
		const [
			scoreDistribution,
			scoreStatistics,
			topContributors,
			timeToFirstScore,
		] = await Promise.all([
			this.analyticsService.getScoreDistribution(query.periodId),
			this.analyticsService.getScoreStatistics(query.periodId),
			this.analyticsService.getTopContributors(query.periodId),
			this.analyticsService.getTimeToFirstScore(query.periodId),
		]);

		return {
			scoreDistribution,
			scoreStatistics,
			topContributors,
			timeToFirstScore,
		};
	}

	// ============================================
	// 5. 이탈 및 참여 심화 분석
	// ============================================

	@Get("churn-analysis")
	@ApiOperation({
		summary: "이탈 분석 통합 조회",
		description: "1회성 사용자 비율, 이탈 패턴을 통합 조회합니다.",
	})
	@ApiResponse({
		status: 200,
		description: "이탈 분석 통계",
		type: ChurnAnalysisResponseDto,
	})
	async getChurnAnalysis(
		@Query() query: AnalyticsQueryDto,
	): Promise<ChurnAnalysisResponseDto> {
		const [oneTimeUserRate, churnStatus] = await Promise.all([
			this.analyticsService.getOneTimeUserRate(query.periodId),
			this.analyticsService.getChurnStatus(query.periodId),
		]);

		return {
			oneTimeUserRate,
			churnStatus,
		};
	}

	// ============================================
	// 6. 특정 기간 심화 분석
	// ============================================

	@Get("time-range")
	@ApiOperation({
		summary: "특정 기간 분석 조회",
		description: "특정 날짜 범위의 시간대별 활동 패턴을 조회합니다.",
	})
	@ApiResponse({
		status: 200,
		description: "특정 기간 분석 통계",
		type: TimeRangeAnalysisResponseDto,
	})
	async getTimeRangeAnalysis(
		@Query() query: DateRangeQueryDto,
	): Promise<TimeRangeAnalysisResponseDto> {
		const timeRangeActivity = await this.analyticsService.getTimeRangeActivity(
			query.startDate,
			query.endDate,
		);

		return {
			timeRangeActivity,
		};
	}
}

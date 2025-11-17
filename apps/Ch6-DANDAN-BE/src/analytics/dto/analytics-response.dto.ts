import { ApiProperty } from "@nestjs/swagger";
import type {
	IAvgZonesPerSession,
	IChurnStatus,
	IDailyActiveUsers,
	IHourlyActivity,
	IOneTimeUserRate,
	IRetentionRate,
	IScoreDistribution,
	IScoreStatistics,
	ISequentialCompletionRate,
	ITeamBalance,
	ITimeRangeActivity,
	ITimeToFirstScore,
	ITopContributor,
	IUserCompletionRate,
	IUserStreak,
	IWeeklyActivity,
	IZoneCompetition,
	IZoneConquestStatus,
	IZonePopularity,
	IZoneSequencePattern,
} from "../interface/analytics.interface";

/**
 * 사용자 참여도 통합 응답 DTO
 */
export class UserEngagementResponseDto {
	@ApiProperty({ description: "일일 활성 사용자" })
	dailyActiveUsers: IDailyActiveUsers[];

	@ApiProperty({ description: "D1 리텐션율" })
	retentionRate: IRetentionRate;

	@ApiProperty({ description: "사용자별 최대 연속 참여일" })
	userStreaks: IUserStreak[];
}

/**
 * 게임 밸런스 통합 응답 DTO
 */
export class GameBalanceResponseDto {
	@ApiProperty({ description: "팀별 활성 유저 분포" })
	teamBalance: ITeamBalance[];

	@ApiProperty({ description: "구역별 경쟁 강도" })
	zoneCompetition: IZoneCompetition[];

	@ApiProperty({ description: "구역 점령 상태" })
	zoneConquestStatus: IZoneConquestStatus[];
}

/**
 * 사용자 행동 패턴 통합 응답 DTO
 */
export class UserBehaviorResponseDto {
	@ApiProperty({ description: "시간대별 활동 분포" })
	hourlyActivity: IHourlyActivity[];

	@ApiProperty({ description: "요일별 활동 분포" })
	weeklyActivity: IWeeklyActivity[];

	@ApiProperty({ description: "구역별 인기도" })
	zonePopularity: IZonePopularity[];

	@ApiProperty({ description: "구역 완료 순서 패턴 (샘플 20명)" })
	zoneSequencePattern: IZoneSequencePattern[];

	@ApiProperty({ description: "순차 완료 비율" })
	sequentialCompletionRate: ISequentialCompletionRate;

	@ApiProperty({ description: "평균 세션당 완료 구역 수" })
	avgZonesPerSession: IAvgZonesPerSession[];

	@ApiProperty({ description: "사용자별 구역 완료율" })
	userCompletionRate: IUserCompletionRate[];
}

/**
 * 점수 분포 통합 응답 DTO
 */
export class ScoreDistributionResponseDto {
	@ApiProperty({ description: "점수 분포 히스토그램" })
	scoreDistribution: IScoreDistribution[];

	@ApiProperty({ description: "점수 기술 통계" })
	scoreStatistics: IScoreStatistics;

	@ApiProperty({ description: "상위 15명 기여자" })
	topContributors: ITopContributor[];

	@ApiProperty({ description: "첫 점수 획득까지 걸린 시간" })
	timeToFirstScore: ITimeToFirstScore[];
}

/**
 * 이탈 분석 통합 응답 DTO
 */
export class ChurnAnalysisResponseDto {
	@ApiProperty({ description: "1회성 사용자 비율" })
	oneTimeUserRate: IOneTimeUserRate;

	@ApiProperty({ description: "이탈 패턴" })
	churnStatus: IChurnStatus[];
}

/**
 * 특정 기간 분석 응답 DTO
 */
export class TimeRangeAnalysisResponseDto {
	@ApiProperty({ description: "시간대별 활동 패턴" })
	timeRangeActivity: ITimeRangeActivity[];
}

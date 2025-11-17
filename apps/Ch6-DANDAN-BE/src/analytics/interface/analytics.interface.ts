/**
 * Analytics 인터페이스 정의
 * 유저 테스트 통계 데이터 타입
 */

// ============================================
// 1. 사용자 참여도 및 리텐션 지표
// ============================================

/**
 * 일일 활성 사용자 (DAU)
 */
export interface IDailyActiveUsers {
	activityDate: string; // YYYY-MM-DD
	dailyActiveUsers: number;
}

/**
 * 리텐션율 (D1, D2, D3...)
 */
export interface IRetentionRate {
	totalFirstDayUsers: number;
	retainedUsers: number;
	retentionRate: number; // 백분율
}

/**
 * 사용자별 연속 참여일 (Streak)
 */
export interface IUserStreak {
	userId: string;
	maxStreak: number;
}

// ============================================
// 2. 게임 밸런스 지표
// ============================================

/**
 * 팀별 활성 유저 분포
 */
export interface ITeamBalance {
	teamName: string;
	totalAssignedUsers: number;
	activeUsers: number;
	activeRate: number; // 백분율
	teamTotalScore: number;
}

/**
 * 구역별 경쟁 강도
 */
export interface IZoneCompetition {
	zoneName: string;
	leadingTeam: string;
	firstScore: number;
	secondScore: number;
	scoreGap: number;
	competitionStatus: "Very Close" | "Close" | "Dominant";
}

/**
 * 구역 점령 상태
 */
export interface IZoneConquestStatus {
	zoneName: string;
	leadingTeamId: string | null;
	teamName: string | null;
	totalScore: number;
	lastChangeTime: Date;
}

// ============================================
// 3. 사용자 행동 패턴
// ============================================

/**
 * 시간대별 활동 분포
 */
export interface IHourlyActivity {
	hourOfDay: number; // 0-23
	scoreCount: number;
	uniqueUsers: number;
}

/**
 * 요일별 활동 분포
 */
export interface IWeeklyActivity {
	dayOfWeek: string;
	dow: number; // 0 (일요일) ~ 6 (토요일)
	scoreCount: number;
	uniqueUsers: number;
	avgPoints: number;
}

/**
 * 구역별 인기도
 */
export interface IZonePopularity {
	zoneName: string;
	zoneId: number;
	completionCount: number;
	uniqueUsers: number;
	popularityRank: number;
}

/**
 * 구역 완료 순서 패턴
 */
export interface IZoneSequencePattern {
	userId: string;
	zoneSequence: string; // "1 → 2 → 3"
}

/**
 * 순차 완료 비율
 */
export interface ISequentialCompletionRate {
	sequentialUsers: number;
	totalUsers: number;
	sequentialRate: number; // 백분율
}

/**
 * 평균 세션당 완료 구역 수
 */
export interface IAvgZonesPerSession {
	activityDate: string; // YYYY-MM-DD
	avgZonesPerSession: number;
}

/**
 * 사용자별 구역 완료율
 */
export interface IUserCompletionRate {
	userId: string;
	name: string;
	completedZones: number;
	completionRate: number; // 백분율 (0-100)
	totalScore: number;
}

// ============================================
// 4. 점수 및 성과 분포
// ============================================

/**
 * 점수 분포 히스토그램
 */
export interface IScoreDistribution {
	scoreRange: string; // "0점 (비활성)", "1-5점", etc.
	userCount: number;
	percentage: number;
}

/**
 * 점수 기술 통계
 */
export interface IScoreStatistics {
	avgScore: number;
	medianScore: number;
	modeScore: number;
	maxScore: number;
	minScore: number;
	stdDev: number;
}

/**
 * 상위 기여자
 */
export interface ITopContributor {
	rankOverall: number;
	name: string;
	teamName: string;
	totalScore: number;
	rankInTeam: number;
}

/**
 * 첫 점수 획득까지 걸린 시간
 */
export interface ITimeToFirstScore {
	id: string;
	name: string;
	signupTime: Date;
	firstScoreTime: Date;
	hoursToFirstScore: number;
}

// ============================================
// 5. 이탈 및 참여 심화 분석
// ============================================

/**
 * 1회성 사용자 비율
 */
export interface IOneTimeUserRate {
	oneTimeUsers: number;
	totalUsers: number;
	oneTimeRate: number; // 백분율
}

/**
 * 이탈 패턴
 */
export interface IChurnStatus {
	userId: string;
	lastActivityDate: string;
	daysSinceLastActivity: number;
	churnStatus:
		| "Active Today"
		| "Recent (1-2일)"
		| "Inactive (3-7일)"
		| "Churned (7일+)";
}

// ============================================
// 6. 특정 기간 심화 분석
// ============================================

/**
 * 시간대별 활동 패턴 (특정 기간)
 */
export interface ITimeRangeActivity {
	activityDate: string; // YYYY-MM-DD
	hour: number; // 0-23
	scoreCount: number;
	uniqueUsers: number;
}

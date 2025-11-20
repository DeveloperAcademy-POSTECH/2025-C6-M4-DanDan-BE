import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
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
} from "./interface/analytics.interface";

/**
 * Analytics Service
 * 유저 테스트 통계 데이터 조회 전용 서비스
 */
@Injectable()
export class AnalyticsService {
	constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

	// ============================================
	// 1. 사용자 참여도 및 리텐션 지표
	// ============================================

	/**
	 * 1-1. 일일 활성 사용자 (DAU)
	 */
	async getDailyActiveUsers(periodId: string): Promise<IDailyActiveUsers[]> {
		const result = await this.dataSource.query(
			`
      SELECT
        DATE("acquiredAt") as "activityDate",
        COUNT(DISTINCT "userId") as "dailyActiveUsers"
      FROM score_acquisition
      WHERE "periodId" = $1
      GROUP BY DATE("acquiredAt")
      ORDER BY "activityDate"
    `,
			[periodId],
		);

		return result;
	}

	/**
	 * 1-2. 사용자 리텐션율 (D1, D2, D3...)
	 */
	async getRetentionRate(periodId: string, day = 1): Promise<IRetentionRate> {
		const result = await this.dataSource.query(
			`
      WITH first_activity AS (
        SELECT "userId", MIN(DATE("acquiredAt")) as first_date
        FROM score_acquisition
        WHERE "periodId" = $1
        GROUP BY "userId"
      ),
      dn_users AS (
        SELECT DISTINCT fa."userId"
        FROM first_activity fa
        JOIN score_acquisition sa ON sa."userId" = fa."userId"
        WHERE DATE(sa."acquiredAt") = fa.first_date + INTERVAL '1 day' * $2
      )
      SELECT
        COUNT(DISTINCT fa."userId") as "totalFirstDayUsers",
        COUNT(DISTINCT dn."userId") as "retainedUsers",
        ROUND(COUNT(DISTINCT dn."userId")::decimal / NULLIF(COUNT(DISTINCT fa."userId"), 0) * 100, 2) as "retentionRate"
      FROM first_activity fa
      LEFT JOIN dn_users dn ON dn."userId" = fa."userId"
    `,
			[periodId, day],
		);

		return result[0];
	}

	/**
	 * 1-3. 연속 참여일 (Streak) 분포
	 */
	async getUserStreaks(periodId: string): Promise<IUserStreak[]> {
		const result = await this.dataSource.query(
			`
      WITH daily_activity AS (
        SELECT DISTINCT "userId", DATE("acquiredAt") as activity_date
        FROM score_acquisition
        WHERE "periodId" = $1
      ),
      streak_groups AS (
        SELECT
          "userId",
          activity_date,
          activity_date - ROW_NUMBER() OVER (PARTITION BY "userId" ORDER BY activity_date)::int as streak_group
        FROM daily_activity
      )
      SELECT
        "userId",
        MAX(streak_length) as "maxStreak"
      FROM (
        SELECT "userId", COUNT(*) as streak_length
        FROM streak_groups
        GROUP BY "userId", streak_group
      ) sub
      GROUP BY "userId"
      ORDER BY "maxStreak" DESC
    `,
			[periodId],
		);

		return result;
	}

	// ============================================
	// 2. 게임 밸런스 지표
	// ============================================

	/**
	 * 2-1. 팀별 활성 유저 분포
	 */
	async getTeamBalance(periodId: string): Promise<ITeamBalance[]> {
		const result = await this.dataSource.query(
			`
      SELECT
        t."teamName",
        COUNT(DISTINCT ups."userId") as "totalAssignedUsers",
        COUNT(DISTINCT CASE WHEN ups."totalScore" > 0 THEN ups."userId" END) as "activeUsers",
        ROUND(COUNT(DISTINCT CASE WHEN ups."totalScore" > 0 THEN ups."userId" END)::decimal /
              NULLIF(COUNT(DISTINCT ups."userId"), 0) * 100, 2) as "activeRate",
        COALESCE(SUM(ups."totalScore"), 0) as "teamTotalScore"
      FROM team t
      JOIN user_period_status ups ON t.id = ups."teamId"
      WHERE ups."periodId" = $1
      GROUP BY t.id, t."teamName"
    `,
			[periodId],
		);

		return result;
	}

	/**
	 * 2-2. 구역별 경쟁 강도 (팀 간 점수 차이)
	 */
	async getZoneCompetition(periodId: string): Promise<IZoneCompetition[]> {
		const result = await this.dataSource.query(
			`
      WITH zone_scores AS (
        SELECT
          z."zoneName",
          zts."zoneId",
          t."teamName",
          zts."totalScore",
          ROW_NUMBER() OVER (PARTITION BY zts."zoneId" ORDER BY zts."totalScore" DESC) as rank
        FROM zone_team_score zts
        JOIN zone z ON z.id = zts."zoneId"
        JOIN team t ON t.id = zts."teamId"
        WHERE zts."periodId" = $1
      )
      SELECT
        "zoneName",
        MAX(CASE WHEN rank = 1 THEN "teamName" END) as "leadingTeam",
        COALESCE(MAX(CASE WHEN rank = 1 THEN "totalScore" END), 0) as "firstScore",
        COALESCE(MAX(CASE WHEN rank = 2 THEN "totalScore" END), 0) as "secondScore",
        COALESCE(MAX(CASE WHEN rank = 1 THEN "totalScore" END), 0) - COALESCE(MAX(CASE WHEN rank = 2 THEN "totalScore" END), 0) as "scoreGap",
        CASE
          WHEN COALESCE(MAX(CASE WHEN rank = 1 THEN "totalScore" END), 0) - COALESCE(MAX(CASE WHEN rank = 2 THEN "totalScore" END), 0) <= 3 THEN 'Very Close'
          WHEN COALESCE(MAX(CASE WHEN rank = 1 THEN "totalScore" END), 0) - COALESCE(MAX(CASE WHEN rank = 2 THEN "totalScore" END), 0) <= 10 THEN 'Close'
          ELSE 'Dominant'
        END as "competitionStatus"
      FROM zone_scores
      GROUP BY "zoneId", "zoneName"
      ORDER BY "scoreGap"
    `,
			[periodId],
		);

		return result;
	}

	/**
	 * 2-3. 구역 점령 상태
	 */
	async getZoneConquestStatus(
		periodId: string,
	): Promise<IZoneConquestStatus[]> {
		const result = await this.dataSource.query(
			`
      SELECT
        z."zoneName",
        zcs."leadingTeamId",
        t."teamName",
        COALESCE(zts."totalScore", 0) as "totalScore",
        zcs."updatedAt" as "lastChangeTime"
      FROM zone_conquest_status zcs
      JOIN zone z ON z.id = zcs."zoneId"
      LEFT JOIN team t ON t.id = zcs."leadingTeamId"
      LEFT JOIN zone_team_score zts ON zts."zoneId" = zcs."zoneId" AND zts."teamId" = zcs."leadingTeamId" AND zts."periodId" = $1
      WHERE zcs."periodId" = $1
      ORDER BY z.id
    `,
			[periodId],
		);

		return result;
	}

	// ============================================
	// 3. 사용자 행동 패턴
	// ============================================

	/**
	 * 3-1. 시간대별 활동 분포 (피크 타임)
	 */
	async getHourlyActivity(periodId: string): Promise<IHourlyActivity[]> {
		const result = await this.dataSource.query(
			`
      SELECT
        EXTRACT(HOUR FROM "acquiredAt")::int as "hourOfDay",
        COUNT(*)::int as "scoreCount",
        COUNT(DISTINCT "userId")::int as "uniqueUsers"
      FROM score_acquisition
      WHERE "periodId" = $1
      GROUP BY EXTRACT(HOUR FROM "acquiredAt")
      ORDER BY "hourOfDay"
    `,
			[periodId],
		);

		return result;
	}

	/**
	 * 3-2. 요일별 활동 분포
	 */
	async getWeeklyActivity(periodId: string): Promise<IWeeklyActivity[]> {
		const result = await this.dataSource.query(
			`
      SELECT
        TO_CHAR("acquiredAt", 'Day') as "dayOfWeek",
        EXTRACT(DOW FROM "acquiredAt")::int as "dow",
        COUNT(*)::int as "scoreCount",
        COUNT(DISTINCT "userId")::int as "uniqueUsers",
        COALESCE(AVG(points), 0) as "avgPoints"
      FROM score_acquisition
      WHERE "periodId" = $1
      GROUP BY TO_CHAR("acquiredAt", 'Day'), EXTRACT(DOW FROM "acquiredAt")
      ORDER BY "dow"
    `,
			[periodId],
		);

		return result;
	}

	/**
	 * 3-3. 구역별 인기도 (완료 빈도)
	 */
	async getZonePopularity(periodId: string): Promise<IZonePopularity[]> {
		const result = await this.dataSource.query(
			`
      SELECT
        z."zoneName",
        z.id as "zoneId",
        COUNT(wc.id)::int as "completionCount",
        COUNT(DISTINCT wc."userId")::int as "uniqueUsers",
        RANK() OVER (ORDER BY COUNT(wc.id) DESC)::int as "popularityRank"
      FROM zone z
      LEFT JOIN walk_completion wc ON z.id = wc."zoneId" AND wc."periodId" = $1
      GROUP BY z.id, z."zoneName"
      ORDER BY "completionCount" DESC
    `,
			[periodId],
		);

		return result;
	}

	/**
	 * 3-4. 구역 완료 순서 패턴 (샘플 20명)
	 */
	async getZoneSequencePattern(
		periodId: string,
	): Promise<IZoneSequencePattern[]> {
		const result = await this.dataSource.query(
			`
      WITH numbered_walks AS (
        SELECT
          "userId",
          "zoneId",
          "completedAt",
          ROW_NUMBER() OVER (PARTITION BY "userId" ORDER BY "completedAt") as walk_order
        FROM walk_completion
        WHERE "periodId" = $1
      )
      SELECT
        "userId",
        STRING_AGG("zoneId"::text, ' → ' ORDER BY walk_order) as "zoneSequence"
      FROM numbered_walks
      WHERE walk_order <= 3
      GROUP BY "userId"
      LIMIT 20
    `,
			[periodId],
		);

		return result;
	}

	/**
	 * 3-4-2. 순차 완료 비율 (1→2→3 순서)
	 */
	async getSequentialCompletionRate(
		periodId: string,
	): Promise<ISequentialCompletionRate> {
		const result = await this.dataSource.query(
			`
      WITH numbered_walks AS (
        SELECT
          "userId",
          "zoneId",
          "completedAt",
          ROW_NUMBER() OVER (PARTITION BY "userId" ORDER BY "completedAt") as walk_order
        FROM walk_completion
        WHERE "periodId" = $1
      ),
      user_sequences AS (
        SELECT
          "userId",
          STRING_AGG("zoneId"::text, ' → ' ORDER BY walk_order) as zone_sequence
        FROM numbered_walks
        GROUP BY "userId"
      )
      SELECT
        COUNT(CASE WHEN zone_sequence LIKE '1 → 2 → 3%' THEN 1 END)::int as "sequentialUsers",
        COUNT(*)::int as "totalUsers",
        ROUND(COUNT(CASE WHEN zone_sequence LIKE '1 → 2 → 3%' THEN 1 END)::decimal / NULLIF(COUNT(*), 0) * 100, 2) as "sequentialRate"
      FROM user_sequences
    `,
			[periodId],
		);

		return result[0];
	}

	/**
	 * 3-5. 평균 세션당 완료 구역 수
	 */
	async getAvgZonesPerSession(
		periodId: string,
	): Promise<IAvgZonesPerSession[]> {
		const result = await this.dataSource.query(
			`
      SELECT
        activity_date as "activityDate",
        AVG(zones_per_day) as "avgZonesPerSession"
      FROM (
        SELECT
          "userId",
          DATE("completedAt") as activity_date,
          COUNT(DISTINCT "zoneId") as zones_per_day
        FROM walk_completion
        WHERE "periodId" = $1
        GROUP BY "userId", DATE("completedAt")
      ) daily_stats
      GROUP BY activity_date
      ORDER BY "activityDate"
    `,
			[periodId],
		);

		return result;
	}

	/**
	 * 3-6. 사용자별 구역 완료율
	 */
	async getUserCompletionRate(
		periodId: string,
	): Promise<IUserCompletionRate[]> {
		const result = await this.dataSource.query(
			`
      SELECT
        u.id as "userId",
        u.name,
        COUNT(DISTINCT wc."zoneId")::int as "completedZones",
        ROUND(COUNT(DISTINCT wc."zoneId")::decimal / 15 * 100, 2) as "completionRate",
        COALESCE(ups."totalScore", 0)::int as "totalScore"
      FROM "user" u
      LEFT JOIN walk_completion wc ON u.id = wc."userId" AND wc."periodId" = $1
      LEFT JOIN user_period_status ups ON u.id = ups."userId" AND ups."periodId" = $1
      GROUP BY u.id, u.name, ups."totalScore"
      HAVING COUNT(DISTINCT wc."zoneId") > 0
      ORDER BY "completedZones" DESC
    `,
			[periodId],
		);

		return result;
	}

	// ============================================
	// 4. 점수 및 성과 분포
	// ============================================

	/**
	 * 4-1. 점수 분포 히스토그램
	 */
	async getScoreDistribution(periodId: string): Promise<IScoreDistribution[]> {
		const result = await this.dataSource.query(
			`
      SELECT
        CASE
          WHEN "totalScore" = 0 THEN '0점 (비활성)'
          WHEN "totalScore" BETWEEN 1 AND 5 THEN '1-5점'
          WHEN "totalScore" BETWEEN 6 AND 10 THEN '6-10점'
          WHEN "totalScore" BETWEEN 11 AND 15 THEN '11-15점'
          WHEN "totalScore" > 15 THEN '15점 초과'
        END as "scoreRange",
        COUNT(*)::int as "userCount",
        ROUND(COUNT(*)::decimal / SUM(COUNT(*)) OVER () * 100, 2) as "percentage"
      FROM user_period_status
      WHERE "periodId" = $1
      GROUP BY "scoreRange"
      ORDER BY MIN("totalScore")
    `,
			[periodId],
		);

		return result;
	}

	/**
	 * 4-2. 평균/중간값/최빈값 점수
	 */
	async getScoreStatistics(periodId: string): Promise<IScoreStatistics> {
		const result = await this.dataSource.query(
			`
      SELECT
        ROUND(AVG("totalScore"), 2) as "avgScore",
        PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY "totalScore") as "medianScore",
        MODE() WITHIN GROUP (ORDER BY "totalScore") as "modeScore",
        MAX("totalScore")::int as "maxScore",
        MIN("totalScore")::int as "minScore",
        COALESCE(STDDEV("totalScore"), 0) as "stdDev"
      FROM user_period_status
      WHERE "periodId" = $1 AND "totalScore" > 0
    `,
			[periodId],
		);

		return result[0];
	}

	/**
	 * 4-3. 상위 기여자 점수 분석
	 */
	async getTopContributors(periodId: string): Promise<ITopContributor[]> {
		const result = await this.dataSource.query(
			`
      SELECT
        ups."rankOverall",
        u.name,
        t."teamName",
        ups."totalScore",
        ups."rankInTeam"
      FROM user_period_status ups
      JOIN "user" u ON u.id = ups."userId"
      JOIN team t ON t.id = ups."teamId"
      WHERE ups."periodId" = $1
      ORDER BY ups."totalScore" DESC, ups."firstAcquiredAt" ASC
      LIMIT 15
    `,
			[periodId],
		);

		return result;
	}

	/**
	 * 4-4. 첫 점수 획득까지 걸린 시간
	 */
	async getTimeToFirstScore(periodId: string): Promise<ITimeToFirstScore[]> {
		const result = await this.dataSource.query(
			`
      SELECT
        u.id,
        u.name,
        u."createdAt" as "signupTime",
        MIN(sa."acquiredAt") as "firstScoreTime",
        EXTRACT(EPOCH FROM (MIN(sa."acquiredAt") - u."createdAt")) / 3600 as "hoursToFirstScore"
      FROM "user" u
      JOIN score_acquisition sa ON u.id = sa."userId"
      WHERE sa."periodId" = $1
      GROUP BY u.id, u.name, u."createdAt"
      ORDER BY "hoursToFirstScore"
    `,
			[periodId],
		);

		return result;
	}

	// ============================================
	// 5. 이탈 및 참여 심화 분석
	// ============================================

	/**
	 * 5-1. 1회성 사용자 비율
	 */
	async getOneTimeUserRate(periodId: string): Promise<IOneTimeUserRate> {
		const result = await this.dataSource.query(
			`
      WITH user_activity_days AS (
        SELECT
          "userId",
          COUNT(DISTINCT DATE("acquiredAt")) as active_days
        FROM score_acquisition
        WHERE "periodId" = $1
        GROUP BY "userId"
      )
      SELECT
        COUNT(CASE WHEN active_days = 1 THEN 1 END)::int as "oneTimeUsers",
        COUNT(*)::int as "totalUsers",
        ROUND(COUNT(CASE WHEN active_days = 1 THEN 1 END)::decimal / NULLIF(COUNT(*), 0) * 100, 2) as "oneTimeRate"
      FROM user_activity_days
    `,
			[periodId],
		);

		return result[0];
	}

	/**
	 * 5-2. 이탈 패턴 (마지막 활동 이후 경과일)
	 */
	async getChurnStatus(periodId: string): Promise<IChurnStatus[]> {
		const result = await this.dataSource.query(
			`
      SELECT
        "userId",
        MAX(DATE("acquiredAt"))::text as "lastActivityDate",
        (CURRENT_DATE - MAX(DATE("acquiredAt")))::int as "daysSinceLastActivity",
        CASE
          WHEN CURRENT_DATE - MAX(DATE("acquiredAt")) = 0 THEN 'Active Today'
          WHEN CURRENT_DATE - MAX(DATE("acquiredAt")) BETWEEN 1 AND 2 THEN 'Recent (1-2일)'
          WHEN CURRENT_DATE - MAX(DATE("acquiredAt")) BETWEEN 3 AND 7 THEN 'Inactive (3-7일)'
          ELSE 'Churned (7일+)'
        END as "churnStatus"
      FROM score_acquisition
      WHERE "periodId" = $1
      GROUP BY "userId"
    `,
			[periodId],
		);

		return result;
	}

	// ============================================
	// 6. 특정 기간 심화 분석
	// ============================================

	/**
	 * 6-1. 데이터베이스 점수 획득 데이터 디버깅
	 * (개발/테스트용 - 프로덕션에서는 제거 권장)
	 */
	async debugScoreAcquisitionData(startDate?: string, endDate?: string) {
		const baseQuery = `
      SELECT
        COUNT(*) as total_count,
        MIN("acquiredAt") as earliest_record,
        MAX("acquiredAt") as latest_record,
        MIN("acquiredAt" AT TIME ZONE 'UTC') as earliest_utc,
        MAX("acquiredAt" AT TIME ZONE 'UTC') as latest_utc,
        COUNT(DISTINCT DATE("acquiredAt" AT TIME ZONE 'UTC')) as unique_dates
      FROM score_acquisition
    `;

		const whereClause =
			startDate && endDate
				? `WHERE "acquiredAt" AT TIME ZONE 'UTC' >= $1::timestamp AND "acquiredAt" AT TIME ZONE 'UTC' < ($2::timestamp + INTERVAL '1 day')`
				: "";

		const params = startDate && endDate ? [startDate, endDate] : [];

		const result = await this.dataSource.query(baseQuery + whereClause, params);

		console.log("[Analytics] Debug score_acquisition data:", result[0]);
		return result[0];
	}

	/**
	 * 6-2. 시간대별 활동 패턴 (특정 기간)
	 */
	async getTimeRangeActivity(
		startDate: string,
		endDate: string,
	): Promise<ITimeRangeActivity[]> {
		// Debug logging
		console.log("[Analytics] getTimeRangeActivity params:", {
			startDate,
			endDate,
		});

		const result = await this.dataSource.query(
			`
      SELECT
        DATE("acquiredAt" AT TIME ZONE 'UTC')::text as "activityDate",
        EXTRACT(HOUR FROM "acquiredAt" AT TIME ZONE 'UTC')::int as "hour",
        COUNT(*)::int as "scoreCount",
        COUNT(DISTINCT "userId")::int as "uniqueUsers"
      FROM score_acquisition
      WHERE "acquiredAt" AT TIME ZONE 'UTC' >= ($1::date AT TIME ZONE 'UTC')
  AND "acquiredAt" AT TIME ZONE 'UTC' < (($2::date + INTERVAL '1 day') AT TIME ZONE 'UTC')
      GROUP BY DATE("acquiredAt" AT TIME ZONE 'UTC'), EXTRACT(HOUR FROM "acquiredAt" AT TIME ZONE 'UTC')
      ORDER BY "activityDate", "hour"
    `,
			[startDate, endDate],
		);

		console.log(
			"[Analytics] getTimeRangeActivity result count:",
			result.length,
		);

		return result;
	}
}

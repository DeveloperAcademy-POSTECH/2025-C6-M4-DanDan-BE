/**
 * KST (Korea Standard Time, UTC+09:00) 타임존 유틸리티
 *
 * Docker 환경에서 시스템 타임존이 UTC인 경우에도 KST 기준 날짜 연산을 보장합니다.
 * 모든 함수는 입력 Date 객체를 변경하지 않으며, 새로운 Date 객체를 반환합니다.
 *
 * @example
 * // Cron이 KST 00:01에 실행되는 경우
 * import { getKSTTodayStart, getKSTThisWeekMonday } from '@common/util/kst-date.util';
 *
 * const todayStart = getKSTTodayStart(); // KST 오늘 00:00:00.000
 * const mondayStart = getKSTThisWeekMonday(); // KST 이번 주 월요일 00:00:00.000
 */

/**
 * KST 타임존 오프셋 (밀리초)
 * UTC+09:00 = 9시간 = 9 * 60 * 60 * 1000
 */
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Core KST Timezone Functions
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * 현재 KST 시간 가져오기
 *
 * @returns KST 기준 현재 시간
 *
 * @example
 * // 시스템 시간이 2025-11-17 06:30 UTC인 경우
 * const now = getKSTNow(); // 2025-11-17 15:30 KST (UTC+9시간)
 */
export function getKSTNow(): Date {
	const now = new Date();
	return new Date(now.getTime() + KST_OFFSET_MS);
}

/**
 * UTC Date를 KST Date로 변환
 *
 * @param utcDate - UTC 기준 Date
 * @returns KST 기준 Date (UTC+09:00)
 *
 * @example
 * const utc = new Date('2025-11-17T00:00:00Z'); // UTC 자정
 * const kst = toKST(utc); // 2025-11-17 09:00 KST
 */
export function toKST(utcDate: Date): Date {
	return new Date(utcDate.getTime() + KST_OFFSET_MS);
}

/**
 * KST Date를 UTC Date로 변환
 *
 * @param kstDate - KST 기준 Date
 * @returns UTC 기준 Date
 *
 * @example
 * const kst = new Date('2025-11-17T09:00:00+09:00'); // KST 09:00
 * const utc = toUTC(kst); // 2025-11-17 00:00 UTC
 */
export function toUTC(kstDate: Date): Date {
	return new Date(kstDate.getTime() - KST_OFFSET_MS);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Day Boundary Functions (가장 많이 사용됨)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * KST 기준 오늘의 시작 시간 (00:00:00.000)
 *
 * @returns KST 오늘 00:00:00.000
 *
 * @example
 * // 시스템 시간이 2025-11-17 15:30 UTC (= 2025-11-18 00:30 KST)인 경우
 * const todayStart = getKSTTodayStart(); // 2025-11-18 00:00:00.000 KST
 */
export function getKSTTodayStart(): Date {
	const now = getKSTNow();
	now.setHours(0, 0, 0, 0);
	return now;
}

/**
 * KST 기준 오늘의 종료 시간 (23:59:59.999)
 *
 * @returns KST 오늘 23:59:59.999
 *
 * @example
 * // 시스템 시간이 2025-11-17 15:30 UTC (= 2025-11-18 00:30 KST)인 경우
 * const todayEnd = getKSTTodayEnd(); // 2025-11-18 23:59:59.999 KST
 */
export function getKSTTodayEnd(): Date {
	const now = getKSTNow();
	now.setHours(23, 59, 59, 999);
	return now;
}

/**
 * KST 기준 내일의 시작 시간 (00:00:00.000)
 *
 * @returns KST 내일 00:00:00.000
 *
 * @example
 * // 시스템 시간이 2025-11-17 15:30 UTC (= 2025-11-18 00:30 KST)인 경우
 * const tomorrowStart = getKSTTomorrowStart(); // 2025-11-19 00:00:00.000 KST
 */
export function getKSTTomorrowStart(): Date {
	const today = getKSTTodayStart();
	today.setDate(today.getDate() + 1);
	return today;
}

/**
 * 특정 Date의 KST 기준 시작 시간 (00:00:00.000)
 *
 * @param date - 기준 날짜
 * @returns KST 기준 해당 날짜 00:00:00.000
 *
 * @example
 * const someDate = new Date('2025-11-17T15:30:00Z');
 * const dayStart = getKSTDayStart(someDate); // 2025-11-18 00:00:00.000 KST
 */
export function getKSTDayStart(date: Date): Date {
	const kstDate = toKST(date);
	kstDate.setHours(0, 0, 0, 0);
	return kstDate;
}

/**
 * 특정 Date의 KST 기준 종료 시간 (23:59:59.999)
 *
 * @param date - 기준 날짜
 * @returns KST 기준 해당 날짜 23:59:59.999
 *
 * @example
 * const someDate = new Date('2025-11-17T15:30:00Z');
 * const dayEnd = getKSTDayEnd(someDate); // 2025-11-18 23:59:59.999 KST
 */
export function getKSTDayEnd(date: Date): Date {
	const kstDate = toKST(date);
	kstDate.setHours(23, 59, 59, 999);
	return kstDate;
}

/**
 * KST 기준 어제의 시작 시간 (00:00:00.000)
 *
 * @returns KST 어제 00:00:00.000
 *
 * @example
 * // 시스템 시간이 2025-11-17 15:30 UTC (= 2025-11-18 00:30 KST)인 경우
 * const yesterdayStart = getKSTYesterdayStart(); // 2025-11-17 00:00:00.000 KST
 */
export function getKSTYesterdayStart(): Date {
	const today = getKSTTodayStart();
	today.setDate(today.getDate() - 1);
	return today;
}

/**
 * KST 기준 어제의 종료 시간 (23:59:59.999)
 *
 * @returns KST 어제 23:59:59.999
 *
 * @example
 * // 시스템 시간이 2025-11-17 15:30 UTC (= 2025-11-18 00:30 KST)인 경우
 * const yesterdayEnd = getKSTYesterdayEnd(); // 2025-11-17 23:59:59.999 KST
 */
export function getKSTYesterdayEnd(): Date {
	const today = getKSTTodayStart();
	today.setDate(today.getDate() - 1);
	today.setHours(23, 59, 59, 999);
	return today;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Week Boundary Functions
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * KST 기준 이번 주 월요일 00:00:00.000
 *
 * @returns KST 기준 이번 주 월요일 시작 시간
 *
 * @example
 * // 시스템 시간이 2025-11-17 15:30 UTC (= 2025-11-18 00:30 KST, 화요일)인 경우
 * const monday = getKSTThisWeekMonday(); // 2025-11-17 00:00:00.000 KST (월요일)
 */
export function getKSTThisWeekMonday(): Date {
	const now = getKSTNow();
	const dayOfWeek = now.getDay(); // 0 (일요일) ~ 6 (토요일)

	// 월요일(1)까지의 일수 계산
	// 일요일(0)인 경우 → 6일 전
	// 월요일(1)인 경우 → 0일 전
	// 화요일(2)인 경우 → 1일 전
	const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

	const monday = new Date(now);
	monday.setDate(monday.getDate() - daysFromMonday);
	monday.setHours(0, 0, 0, 0);

	return monday;
}

/**
 * KST 기준 이번 주 일요일 23:59:59.999
 *
 * @returns KST 기준 이번 주 일요일 종료 시간
 *
 * @example
 * // 시스템 시간이 2025-11-17 15:30 UTC (= 2025-11-18 00:30 KST, 화요일)인 경우
 * const sunday = getKSTThisWeekSunday(); // 2025-11-23 23:59:59.999 KST (일요일)
 */
export function getKSTThisWeekSunday(): Date {
	const monday = getKSTThisWeekMonday();
	const sunday = new Date(monday);
	sunday.setDate(sunday.getDate() + 6);
	sunday.setHours(23, 59, 59, 999);

	return sunday;
}

/**
 * KST 기준 다음 주 월요일 00:00:00.000
 *
 * @returns KST 기준 다음 주 월요일 시작 시간
 *
 * @example
 * // 시스템 시간이 2025-11-17 15:30 UTC (= 2025-11-18 00:30 KST, 화요일)인 경우
 * const nextMonday = getKSTNextWeekMonday(); // 2025-11-24 00:00:00.000 KST (다음 주 월요일)
 */
export function getKSTNextWeekMonday(): Date {
	const monday = getKSTThisWeekMonday();
	monday.setDate(monday.getDate() + 7);
	return monday;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Date Formatting Functions
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * KST 기준 날짜를 YYYY-MM-DD 형식으로 변환
 *
 * @param date - 변환할 날짜 (생략 시 현재 KST 시간)
 * @returns "YYYY-MM-DD" 형식 문자열
 *
 * @example
 * const kstDate = getKSTNow();
 * const formatted = formatKSTDate(kstDate); // "2025-11-18"
 */
export function formatKSTDate(date?: Date): string {
	const kstDate = date ? toKST(date) : getKSTNow();

	const year = kstDate.getFullYear();
	const month = String(kstDate.getMonth() + 1).padStart(2, "0");
	const day = String(kstDate.getDate()).padStart(2, "0");

	return `${year}-${month}-${day}`;
}

/**
 * KST 기준 날짜를 ISO 8601 형식으로 변환
 *
 * @param date - 변환할 날짜 (생략 시 현재 KST 시간)
 * @returns ISO 8601 형식 문자열 (KST 기준)
 *
 * @example
 * const kstDate = getKSTNow();
 * const iso = toKSTISOString(kstDate); // "2025-11-18T15:30:00.000+09:00"
 */
export function toKSTISOString(date?: Date): string {
	const kstDate = date ? toKST(date) : getKSTNow();
	const isoString = kstDate.toISOString();

	// ISO 문자열에서 'Z' (UTC 표시)를 제거하고 KST 오프셋 추가
	return isoString.replace("Z", "+09:00");
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Week of Month Calculation (Integration with Existing Utilities)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * KST 기준 특정 날짜가 해당 월의 몇 번째 주차인지 계산
 *
 * 계산 방식:
 * - 해당 월의 1일이 속한 주를 1주차로 시작
 * - 월요일을 주의 시작으로 간주
 * - 예: 11월 1일이 수요일이면, 11월 1-3일이 1주차, 11월 4-10일이 2주차
 *
 * @param date - 주차를 계산할 날짜 (생략 시 현재 KST 시간)
 * @returns 해당 월의 주차 (1부터 시작)
 *
 * @example
 * // 2025년 11월 17일 (월요일)
 * const weekIndex = getKSTWeekOfMonth(new Date('2025-11-17')); // 3
 */
export function getKSTWeekOfMonth(date?: Date): number {
	const kstDate = date ? toKST(date) : getKSTNow();

	// 해당 월의 1일
	const firstDayOfMonth = new Date(kstDate);
	firstDayOfMonth.setDate(1);
	firstDayOfMonth.setHours(0, 0, 0, 0);

	// 1일의 요일 (0=일요일, 1=월요일, ..., 6=토요일)
	const firstDayOfWeek = firstDayOfMonth.getDay();

	// 1일이 월요일(1)부터 떨어진 일수 계산
	// 일요일(0)인 경우 → 6일 후가 다음 월요일
	// 월요일(1)인 경우 → 0일 (이미 월요일)
	// 화요일(2)인 경우 → 6일 후가 다음 월요일
	const daysToFirstMonday = firstDayOfWeek === 0 ? 1 : 8 - firstDayOfWeek;

	// 1일부터 현재 날짜까지의 일수
	const currentDay = kstDate.getDate();

	// 주차 계산
	// - 1일이 월요일이면 첫 주는 1일부터 시작
	// - 1일이 월요일이 아니면 첫 주는 1일부터 첫 번째 일요일까지
	if (currentDay < daysToFirstMonday) {
		// 1주차 (월의 시작 ~ 첫 번째 월요일 전)
		return 1;
	}

	// 첫 번째 월요일 이후의 경우
	const daysAfterFirstMonday = currentDay - daysToFirstMonday + 1;
	const weekIndex = Math.ceil(daysAfterFirstMonday / 7) + 1;

	return weekIndex;
}

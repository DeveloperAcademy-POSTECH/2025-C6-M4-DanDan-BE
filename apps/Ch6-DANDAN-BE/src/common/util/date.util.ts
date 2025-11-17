/**
 * 날짜 관련 유틸리티 함수 모음
 *
 * ⚠️ 타임존 관련 주의사항:
 * - 아래 함수들은 시스템 로컬 타임존(Docker 환경에서는 UTC)을 사용합니다.
 * - KST(한국 표준시, UTC+09:00) 기준으로 날짜를 다루어야 하는 경우,
 *   `kst-date.util.ts`의 함수들을 사용하세요.
 *
 * @see kst-date.util.ts - KST 기준 날짜 처리 유틸리티
 */

/**
 * 특정 날짜가 해당 월의 몇 번째 주차인지 계산
 *
 * 계산 방식:
 * - 해당 월의 첫 번째 월요일을 1주차로 간주
 * - 첫 번째 월요일 이전 날짜들은 0주차로 간주
 *
 * @param date - 주차를 계산할 날짜
 * @returns 해당 월의 주차 (0부터 시작)
 *
 * @example
 * // 2025년 11월 3일 (월요일, 11월 첫 월요일)
 * getWeekOfMonth(new Date(2025, 10, 3)) // 1
 *
 * // 2025년 11월 10일 (월요일, 11월 두 번째 월요일)
 * getWeekOfMonth(new Date(2025, 10, 10)) // 2
 *
 * // 2025년 11월 1일 (토요일, 첫 월요일 이전)
 * getWeekOfMonth(new Date(2025, 10, 1)) // 0
 */
export function getWeekOfMonth(date: Date): number {
	// 1. 해당 월의 1일 구하기
	const firstDayOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);

	// 2. 해당 월의 첫 번째 월요일 찾기
	const firstMonday = new Date(firstDayOfMonth);
	const dayOfWeek = firstDayOfMonth.getDay(); // 0(일) ~ 6(토)

	// 월요일(1)까지 날짜 이동
	if (dayOfWeek === 0) {
		// 일요일이면 다음 월요일 (6일 후)
		firstMonday.setDate(firstDayOfMonth.getDate() + 1);
	} else if (dayOfWeek !== 1) {
		// 월요일이 아니면 다음 월요일로 이동
		const daysUntilMonday = (8 - dayOfWeek) % 7;
		firstMonday.setDate(firstDayOfMonth.getDate() + daysUntilMonday);
	}

	// 3. 첫 번째 월요일 이전이면 0주차
	if (date < firstMonday) {
		return 0;
	}

	// 4. 첫 번째 월요일부터 며칠 지났는지 계산
	const diffTime = date.getTime() - firstMonday.getTime();
	const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

	// 5. 주차 계산 (1주차부터 시작)
	return Math.floor(diffDays / 7) + 1;
}

/**
 * 특정 날짜가 해당 월의 몇 번째 주차인지 계산 (ISO 8601 기준)
 *
 * ISO 8601 방식:
 * - 주의 시작은 월요일
 * - 해당 월에 4일 이상 포함된 주를 해당 월의 주로 간주
 *
 * @param date - 주차를 계산할 날짜
 * @returns 해당 월의 주차 (1부터 시작)
 */
export function getISOWeekOfMonth(date: Date): number {
	// 해당 월의 1일
	const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
	const firstDayOfWeek = (firstDay.getDay() + 6) % 7; // 월요일 = 0

	// 해당 날짜가 월의 몇 번째 날인지
	const dayOfMonth = date.getDate();

	// 첫 주의 시작일 (월요일 기준)
	const firstWeekStart = 1 - firstDayOfWeek;

	// 몇 주차인지 계산
	const weekNumber = Math.ceil((dayOfMonth - firstWeekStart) / 7);

	return Math.max(1, weekNumber);
}

/**
 * 특정 날짜 기준으로 다음 월요일 날짜 구하기
 *
 * @param date - 기준 날짜 (기본값: 현재 시간)
 * @returns 다음 월요일 날짜
 *
 * @example
 * // 2025년 11월 6일 (목요일)
 * getNextMonday(new Date(2025, 10, 6)) // 2025년 11월 10일 (월요일)
 *
 * // 2025년 11월 3일 (월요일)
 * getNextMonday(new Date(2025, 10, 3)) // 2025년 11월 10일 (다음 월요일)
 */
export function getNextMonday(date: Date = new Date()): Date {
	const result = new Date(date);
	const dayOfWeek = result.getDay(); // 0(일) ~ 6(토)

	// 다음 월요일까지 남은 일수 계산
	let daysUntilMonday: number;
	if (dayOfWeek === 0) {
		// 일요일 → 1일 후
		daysUntilMonday = 1;
	} else if (dayOfWeek === 1) {
		// 월요일 → 7일 후 (다음 월요일)
		daysUntilMonday = 7;
	} else {
		// 화~토 → (8 - dayOfWeek)일 후
		daysUntilMonday = 8 - dayOfWeek;
	}

	result.setDate(result.getDate() + daysUntilMonday);
	return result;
}

/**
 * 두 날짜가 같은 월인지 확인
 *
 * @param date1 - 첫 번째 날짜
 * @param date2 - 두 번째 날짜
 * @returns 같은 월이면 true
 */
export function isSameMonth(date1: Date, date2: Date): boolean {
	return (
		date1.getFullYear() === date2.getFullYear() &&
		date1.getMonth() === date2.getMonth()
	);
}

/**
 * 날짜를 "YYYY년 MM월 N주차" 형식 문자열로 변환
 *
 * @param date - 변환할 날짜
 * @returns 형식화된 문자열
 *
 * @example
 * formatWeekOfMonth(new Date(2025, 10, 10)) // "2025년 11월 2주차"
 */
export function formatWeekOfMonth(date: Date): string {
	const year = date.getFullYear();
	const month = date.getMonth() + 1; // 0-based → 1-based
	const week = getWeekOfMonth(date);

	return `${year}년 ${month}월 ${week}주차`;
}

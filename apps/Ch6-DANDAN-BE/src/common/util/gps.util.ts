/**
 * GPS 좌표 관련 유틸리티 함수
 */

/**
 * Haversine 공식을 사용하여 두 GPS 좌표 간의 거리를 계산합니다.
 *
 * @param lat1 - 첫 번째 지점의 위도 (degrees)
 * @param lon1 - 첫 번째 지점의 경도 (degrees)
 * @param lat2 - 두 번째 지점의 위도 (degrees)
 * @param lon2 - 두 번째 지점의 경도 (degrees)
 * @returns 두 지점 간의 거리 (meters)
 *
 * @example
 * ```typescript
 * const distance = calculateDistance(36.019260, 129.343700, 36.019261, 129.343701);
 * console.log(distance); // ~0.14 meters
 * ```
 */
export function calculateDistance(
	lat1: number,
	lon1: number,
	lat2: number,
	lon2: number,
): number {
	const R = 6371e3; // 지구 반지름 (미터)
	const phi1 = (lat1 * Math.PI) / 180; // phi = 위도(라디안)
	const phi2 = (lat2 * Math.PI) / 180;
	const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
	const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

	const a =
		Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
		Math.cos(phi1) *
			Math.cos(phi2) *
			Math.sin(deltaLambda / 2) *
			Math.sin(deltaLambda / 2);
	const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

	const distance = R * c; // 미터 단위

	return distance;
}

/**
 * 주어진 GPS 좌표가 목표 좌표의 특정 반경 내에 있는지 확인합니다.
 *
 * @param currentLat - 현재 위치의 위도
 * @param currentLon - 현재 위치의 경도
 * @param targetLat - 목표 위치의 위도
 * @param targetLon - 목표 위치의 경도
 * @param radiusMeters - 허용 반경 (미터), 기본값 50m
 * @returns 반경 내에 있으면 true, 아니면 false
 *
 * @example
 * ```typescript
 * // 포항 철길숲 1구역 시작 지점
 * const zoneStartLat = 36.019260;
 * const zoneStartLon = 129.343700;
 *
 * // 사용자 현재 위치
 * const userLat = 36.019270;
 * const userLon = 129.343710;
 *
 * const isNearby = isWithinRadius(userLat, userLon, zoneStartLat, zoneStartLon, 50);
 * console.log(isNearby); // true (거리가 50m 이내)
 * ```
 */
export function isWithinRadius(
	currentLat: number,
	currentLon: number,
	targetLat: number,
	targetLon: number,
	radiusMeters = 50,
): boolean {
	const distance = calculateDistance(
		currentLat,
		currentLon,
		targetLat,
		targetLon,
	);
	return distance <= radiusMeters;
}

/**
 * GPS 좌표의 유효성을 검증합니다.
 *
 * @param latitude - 위도 (-90 ~ 90)
 * @param longitude - 경도 (-180 ~ 180)
 * @returns 유효한 좌표이면 true, 아니면 false
 *
 * @example
 * ```typescript
 * isValidCoordinate(36.019260, 129.343700); // true
 * isValidCoordinate(91, 129.343700); // false (위도 범위 초과)
 * isValidCoordinate(36.019260, 181); // false (경도 범위 초과)
 * ```
 */
export function isValidCoordinate(
	latitude: number,
	longitude: number,
): boolean {
	return (
		latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180
	);
}

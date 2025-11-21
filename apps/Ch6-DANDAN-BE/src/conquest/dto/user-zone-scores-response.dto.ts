import { ApiProperty } from "@nestjs/swagger";

/**
 * 구역별 점수 DTO
 */
export class ZoneScoreDto {
	@ApiProperty({
		description: "구역 ID (1~15)",
		example: 1,
		minimum: 1,
		maximum: 15,
	})
	zoneId!: number;

	@ApiProperty({
		description: "해당 구역에서 획득한 총점",
		example: 5,
		minimum: 0,
	})
	totalScore!: number;
}

/**
 * 사용자 구역별 점수 조회 응답 DTO
 */
export class UserZoneScoresResponseDto {
	@ApiProperty({
		description: "구역별 점수 목록 (구역 ID 순으로 정렬, 전체 15개 구역 포함)",
		type: [ZoneScoreDto],
		example: [
			{ zoneId: 1, totalScore: 5 },
			{ zoneId: 2, totalScore: 0 },
			{ zoneId: 3, totalScore: 3 },
		],
	})
	zoneScores!: ZoneScoreDto[];

	constructor(zoneScores: ZoneScoreDto[]) {
		this.zoneScores = zoneScores;
	}
}

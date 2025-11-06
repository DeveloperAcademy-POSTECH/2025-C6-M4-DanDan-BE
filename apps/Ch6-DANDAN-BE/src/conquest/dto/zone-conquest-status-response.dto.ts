import { BaseDto } from "@common/dto";
import { ApiProperty } from "@nestjs/swagger";

/**
 * 팀 점수 정보 DTO
 */
export class TeamScoreDto {
	@ApiProperty({
		description: "팀 ID",
		example: "550e8400-e29b-41d4-a716-446655440000",
	})
	teamId!: string;

	@ApiProperty({
		description: "팀 이름",
		example: "white",
	})
	teamName!: string;

	@ApiProperty({
		description: "팀 총점",
		example: 42,
	})
	totalScore!: number;
}

/**
 * 구역 점령 상태 DTO
 */
export class ZoneStatusDto {
	@ApiProperty({
		description: "구역 ID",
		example: 1,
	})
	zoneId!: number;

	@ApiProperty({
		description: "구역명",
		example: "상생숲길 1-4",
	})
	zoneName!: string;

	@ApiProperty({
		description: "표시 순서",
		example: 1,
	})
	zoneOrder!: number;

	@ApiProperty({
		description: "선두 팀 ID (null이면 동점 또는 점수 없음)",
		example: "550e8400-e29b-41d4-a716-446655440000",
		nullable: true,
	})
	leadingTeamId!: string | null;

	@ApiProperty({
		description: "선두 팀 이름",
		example: "white",
		nullable: true,
	})
	leadingTeamName!: string | null;

	@ApiProperty({
		description: "팀별 점수 목록",
		type: [TeamScoreDto],
	})
	teamScores!: TeamScoreDto[];
}

/**
 * 간소화된 구역 점령 상태 DTO (지도 렌더링용)
 */
export class SimpleZoneStatusDto {
	@ApiProperty({
		description: "구역 ID",
		example: 1,
	})
	zoneId!: number;

	@ApiProperty({
		description: "선두 팀 이름 (null이면 동점 또는 점수 없음)",
		example: "white",
		nullable: true,
	})
	leadingTeamName!: string | null;
}

/**
 * 구역 점령 상태 조회 응답 DTO
 */
export class ZoneConquestStatusResponseDto extends BaseDto {
	@ApiProperty({
		description: "정복전 주기 ID",
		example: "123e4567-e89b-12d3-a456-426614174001",
	})
	periodId: string;

	@ApiProperty({
		description: "점령 구역 상태 DTO",
		example: true,
	})
	zones: ZoneStatusDto[];
}

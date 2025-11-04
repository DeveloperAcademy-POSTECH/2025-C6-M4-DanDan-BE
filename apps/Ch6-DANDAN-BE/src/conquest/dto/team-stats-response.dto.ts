import { BaseDto } from "@common/dto";
import { ApiProperty } from "@nestjs/swagger";

/**
 * 팀 통계 응답 DTO
 */
export class TeamStatsResponseDto extends BaseDto {
	@ApiProperty({
		description: "정복전 기간 ID",
		example: "123e4567-e89b-12d3-a456-426614174001",
	})
	periodId!: string;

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
		description: "팀 색상 (HEX)",
		example: "#FFFFFF",
	})
	teamColor!: string;

	@ApiProperty({
		description: "팀 멤버 수",
		example: 50,
	})
	totalMembers!: number;

	@ApiProperty({
		description: "팀 총점",
		example: 2450,
	})
	totalScore!: number;

	// question: 정말 필요한가?
	@ApiProperty({
		description: "팀 평균 점수",
		example: 49,
	})
	averageScore!: number;

	@ApiProperty({
		description: "점령한 구역 수",
		example: 8,
	})
	zonesConquered!: number;

	@ApiProperty({
		description: "현재 선두 구역 수",
		example: 9,
	})
	zonesLeading!: number;
}

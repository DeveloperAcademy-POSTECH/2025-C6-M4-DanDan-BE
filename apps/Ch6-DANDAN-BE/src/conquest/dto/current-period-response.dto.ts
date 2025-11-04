import { BaseDto } from "@common/dto";
import { ApiProperty } from "@nestjs/swagger";

/**
 * 현재 정복전 기간 데이터 DTO
 */
export class CurrentPeriodResponseDto extends BaseDto {
	@ApiProperty({
		description: "정복전 기간 ID",
		example: "550e8400-e29b-41d4-a716-446655440000",
	})
	periodId!: string;

	@ApiProperty({
		description: "주차 번호",
		example: 1,
	})
	weekIndex!: number;

	@ApiProperty({
		description: "시작 날짜",
		example: "2025-11-04T05:00:00.000Z",
	})
	startDate!: string;

	@ApiProperty({
		description: "종료 날짜",
		example: "2025-11-11T05:00:00.000Z",
	})
	endDate!: string;

	@ApiProperty({
		description: "상태",
		example: "active",
		enum: ["active", "completed"],
	})
	status!: string;

	@ApiProperty({
		description: "승리 팀 ID (완료 시에만)",
		example: "550e8400-e29b-41d4-a716-446655440000",
		nullable: true,
	})
	winningTeamId!: string | null;
}

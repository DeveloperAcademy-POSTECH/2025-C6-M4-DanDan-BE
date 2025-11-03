import { ApiProperty } from "@nestjs/swagger";

/**
 * 현재 정복전 기간 데이터 DTO
 */
export class CurrentPeriodDto {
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

// question: 이것도 응답 포맷 중복임
export class CurrentPeriodResponseDto {
	@ApiProperty({
		description: "성공 여부",
		example: true,
	})
	success!: boolean;

	@ApiProperty({
		description: "메시지",
		example: "현재 정복전 기간을 조회했습니다",
	})
	message!: string;

	@ApiProperty({
		description: "현재 정복전 기간 정보",
		type: CurrentPeriodDto,
	})
	data!: CurrentPeriodDto;

	constructor(data: CurrentPeriodDto) {
		this.success = true;
		this.message = "현재 정복전 기간을 조회했습니다";
		this.data = data;
	}
}

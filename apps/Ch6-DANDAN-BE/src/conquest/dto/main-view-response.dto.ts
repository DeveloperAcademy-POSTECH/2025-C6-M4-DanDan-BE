import { ApiProperty } from "@nestjs/swagger";

/**
 * 팀 정복 상태 DTO
 */
export class TeamConquestDto {
	@ApiProperty({
		description: "팀 이름",
		example: "white",
		enum: ["white", "blue"],
	})
	teamName!: string;

	@ApiProperty({
		description: "팀이 점령한 구역 수",
		example: 8,
	})
	conqueredZones!: number;
}

/**
 * 메인 뷰 데이터 조회 응답 DTO
 */
export class MainViewResponseDto {
	@ApiProperty({
		description: "팀별 정복 상태 목록 (점령 구역 수 내림차순)",
		type: [TeamConquestDto],
	})
	teamConquestStatus!: TeamConquestDto[];

	@ApiProperty({
		description: "사용자 당일 획득 점수",
		example: 3,
	})
	userDailyScore!: number;

	@ApiProperty({
		description: "정복전 기간 시작 날짜 (ISO 8601)",
		example: "2025-11-03T00:00:00.000Z",
	})
	periodStartDate!: string;

	@ApiProperty({
		description: "정복전 기간 종료 날짜 (ISO 8601)",
		example: "2025-11-10T00:00:00.000Z",
	})
	periodEndDate!: string;

	constructor(data: {
		teamConquestStatus: TeamConquestDto[];
		userDailyScore: number;
		periodStartDate: Date;
		periodEndDate: Date;
	}) {
		this.teamConquestStatus = data.teamConquestStatus;
		this.userDailyScore = data.userDailyScore;
		this.periodStartDate = data.periodStartDate.toISOString();
		this.periodEndDate = data.periodEndDate.toISOString();
	}
}

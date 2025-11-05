import { ApiProperty } from "@nestjs/swagger";

/**
 * 팀 간 랭킹 개별 항목 DTO
 */
export class TeamsRankingDto {
	@ApiProperty({
		description: "팀 ID",
		example: "550e8400-e29b-41d4-a716-446655440000",
	})
	teamId!: string;

	@ApiProperty({
		description: "팀 이름",
		example: "white",
		enum: ["white", "blue"],
	})
	teamName!: string;

	@ApiProperty({
		description: "팀 색상 (HEX)",
		example: "#FFFFFF",
	})
	teamColor!: string;

	@ApiProperty({
		description: "점령한 구역 수",
		example: 8,
	})
	conqueredZones!: number;

	@ApiProperty({
		description: "팀 랭킹 (1위부터 시작)",
		example: 1,
	})
	rank!: number;
}

/**
 * 팀 간 랭킹 조회 응답 DTO
 */
export class TeamsRankingResponseDto {
	@ApiProperty({
		description: "정복전 기간 ID",
		example: "123e4567-e89b-12d3-a456-426614174001",
	})
	periodId!: string;

	@ApiProperty({
		description: "팀 간 랭킹 목록 (점령 구역 수 내림차순)",
		type: [TeamsRankingDto],
	})
	rankings!: TeamsRankingDto[];

	constructor(data: { periodId: string; rankings: TeamsRankingDto[] }) {
		this.periodId = data.periodId;
		this.rankings = data.rankings;
	}
}

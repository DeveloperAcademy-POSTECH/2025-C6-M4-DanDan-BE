import { ApiProperty } from "@nestjs/swagger";

/**
 * 상위 기여자 DTO
 */
export class TopContributorDto {
	@ApiProperty({
		description: "프로필 이미지 URL",
		example: "https://storage.example.com/profiles/user-123.png",
		nullable: true,
	})
	profileUrl!: string | null;

	@ApiProperty({
		description: "팀 내 순위",
		example: 1,
	})
	rankInTeam!: number;
}

/**
 * 승리 팀 정보 DTO
 */
export class WinningTeamDto {
	@ApiProperty({
		description: "팀 이름",
		example: "백팀",
	})
	teamName!: string;

	@ApiProperty({
		description: "팀 색상 (HEX 코드)",
		example: "#FFFFFF",
	})
	teamColor!: string;

	@ApiProperty({
		description: "승리 팀이 점령한 구역 수",
		example: 9,
	})
	conqueredZones!: number;
}

/**
 * 게임 주기 결과 응답 DTO
 */
export class PeriodResultResponseDto {
	@ApiProperty({
		description: "승리 팀 정보",
		type: WinningTeamDto,
	})
	winningTeam!: WinningTeamDto;

	@ApiProperty({
		description: "상위 15명 기여자 목록 (우승한 팀 내에서 팀 내 순위 기준)",
		type: [TopContributorDto],
	})
	topContributors!: TopContributorDto[];
}

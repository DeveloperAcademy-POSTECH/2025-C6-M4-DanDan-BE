import { BaseDto } from "@common/dto";
import { ApiProperty } from "@nestjs/swagger";

/**
 * 개별 랭킹 항목 DTO
 */
export class RankingEntryDto {
	@ApiProperty({
		description: "사용자 ID",
		example: "550e8400-e29b-41d4-a716-446655440000",
	})
	userId!: string;

	@ApiProperty({
		description: "사용자 이름",
		example: "홍길동",
	})
	userName!: string;

	@ApiProperty({
		description: "프로필 이미지 URL",
		example: "https://storage.example.com/profiles/user123.jpg",
		nullable: true,
	})
	profileUrl!: string | null;

	@ApiProperty({
		description: "총 점수",
		example: 42,
	})
	totalScore!: number;

	@ApiProperty({
		description: "순위",
		example: 1,
	})
	rank!: number;

	@ApiProperty({
		description: "팀 ID",
		example: "550e8400-e29b-41d4-a716-446655440001",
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
}

/**
 * 팀 랭킹 조회 응답 DTO
 */
export class TeamRankingResponseDto extends BaseDto {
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
		description: "팀 랭킹 목록 (상위 100명)",
		type: [RankingEntryDto],
	})
	rankings!: RankingEntryDto[];
}

/**
 * 전체 랭킹 조회 응답 DTO
 */
export class OverallRankingResponseDto extends BaseDto {
	@ApiProperty({
		description: "정복전 기간 ID",
		example: "123e4567-e89b-12d3-a456-426614174001",
	})
	periodId!: string;

	@ApiProperty({
		description: "전체 랭킹 목록 (상위 100명)",
		type: [RankingEntryDto],
	})
	rankings!: RankingEntryDto[];
}

/**
 * 내 순위 조회 응답 DTO
 */
export class MyRankResponseDto extends BaseDto {
	@ApiProperty({
		description: "정복전 기간 ID",
		example: "123e4567-e89b-12d3-a456-426614174001",
	})
	periodId!: string;

	@ApiProperty({
		description: "사용자 ID",
		example: "550e8400-e29b-41d4-a716-446655440000",
	})
	userId!: string;

	@ApiProperty({
		description: "사용자 이름",
		example: "홍길동",
	})
	userName!: string;

	@ApiProperty({
		description: "프로필 이미지 URL",
		example: "https://storage.example.com/profiles/user123.jpg",
		nullable: true,
	})
	profileUrl!: string | null;

	@ApiProperty({
		description: "총 점수",
		example: 42,
	})
	totalScore!: number;

	@ApiProperty({
		description: "팀 내 순위",
		example: 5,
	})
	rankInTeam!: number;

	@ApiProperty({
		description: "전체 순위",
		example: 12,
	})
	rankOverall!: number;

	@ApiProperty({
		description: "팀 ID",
		example: "550e8400-e29b-41d4-a716-446655440001",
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
}

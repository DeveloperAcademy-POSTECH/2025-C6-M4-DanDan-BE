import { BaseDto } from "@common/dto";
import { ApiProperty } from "@nestjs/swagger";

/**
 * 사용자 기본 정보 DTO
 */
export class UserInfoDto {
	@ApiProperty({
		description: "사용자 ID",
		example: "550e8400-e29b-41d4-a716-446655440000",
	})
	id!: string;

	@ApiProperty({
		description: "사용자 이름",
		example: "홍길동",
	})
	name!: string;

	@ApiProperty({
		description: "프로필 이미지 URL",
		example: "https://storage.example.com/profiles/user123.jpg",
		nullable: true,
	})
	profileUrl!: string | null;

	@ApiProperty({
		description: "총 승리 횟수",
		example: 3,
	})
	totalVictoryCount!: number;

	@ApiProperty({
		description: "누적 총점",
		example: 245,
	})
	totalScore!: number;
}

/**
 * 현재 진행 중인 기간 정보 DTO
 */
export class CurrentPeriodInfoDto {
	@ApiProperty({
		description: "정복전 기간 ID",
		example: "123e4567-e89b-12d3-a456-426614174001",
	})
	// todo: 날짜 기간 보여주기
	periodId!: string;

	@ApiProperty({
		description: "주차 번호",
		example: 5,
	})
	// todo: 달력 기준 - 해당 월의 몇 째주인지 보여주는 값 ( 1 ~ 4, 5)
	weekIndex!: number;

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

	@ApiProperty({
		description: "현재 점수",
		example: 12,
	})
	score!: number;

	@ApiProperty({
		description: "팀 내 순위",
		example: 5,
	})
	rankInTeam!: number;

	@ApiProperty({
		description: "전체 순위",
		example: 45,
	})
	rankOverall!: number;
}

/**
 * 과거 기간 정보 DTO
 */
export class PastPeriodDto {
	@ApiProperty({
		description: "정복전 기간 ID",
		example: "123e4567-e89b-12d3-a456-426614174001",
	})
	// todo: 날짜 기간 보여주기
	periodId!: string;

	@ApiProperty({
		description: "주차 번호",
		example: 4,
	})
	// todo: 달력 기준 - 해당 월의 몇 째주인지 보여주는 값 ( 1 ~ 4, 5)
	weekIndex!: number;

	@ApiProperty({
		description: "팀 ID",
		example: "550e8400-e29b-41d4-a716-446655440001",
	})
	teamId!: string;

	@ApiProperty({
		description: "팀 이름",
		example: "blue",
	})
	teamName!: string;

	@ApiProperty({
		description: "팀 색상 (HEX)",
		example: "#0000FF",
	})
	teamColor!: string;

	@ApiProperty({
		description: "최종 점수",
		example: 58,
	})
	finalScore!: number;

	@ApiProperty({
		description: "팀 내 최종 순위",
		example: 3,
	})
	rankInTeam!: number;

	@ApiProperty({
		description: "전체 최종 순위",
		example: 12,
	})
	rankOverall!: number;

	@ApiProperty({
		description: "소속 팀이 점령한 구역 수",
		example: 9,
	})
	zonesConquered!: number;

	@ApiProperty({
		description: "팀 승리 여부",
		example: true,
	})
	isWinner!: boolean;

	@ApiProperty({
		description: "상위 15명 기여자 여부",
		example: true,
	})
	isTopContributor!: boolean;

	@ApiProperty({
		description: "정복 지도 이미지 URL",
		example: "https://storage.example.com/maps/period-1/user-123.png",
		nullable: true,
	})
	mapImageUrl!: string | null;
}

/**
 * 정복전 히스토리 조회 응답 DTO
 */
export class ConquestHistoryResponseDto extends BaseDto {
	@ApiProperty({
		description: "사용자 기본 정보",
		type: UserInfoDto,
	})
	user!: UserInfoDto;

	@ApiProperty({
		description: "현재 진행 중인 기간 정보 (없으면 null)",
		type: CurrentPeriodInfoDto,
		nullable: true,
	})
	currentPeriod!: CurrentPeriodInfoDto | null;

	@ApiProperty({
		description: "과거 기간들의 기록 (최신순)",
		type: [PastPeriodDto],
	})
	pastPeriods!: PastPeriodDto[];
}

/**
 * 내 정복 지도 조회 응답 DTO
 */
export class MyMapResponseDto extends BaseDto {
	@ApiProperty({
		description: "정복전 기간 ID",
		example: "123e4567-e89b-12d3-a456-426614174001",
	})
	periodId!: string;

	@ApiProperty({
		description: "주차 번호",
		example: 4,
	})
	weekIndex!: number;

	@ApiProperty({
		description: "지도 이미지 URL",
		example: "https://storage.example.com/maps/period-1/user-123.png",
	})
	mapImageUrl!: string;

	@ApiProperty({
		description: "S3 객체 키",
		example: "maps/period-1/user-123.png",
	})
	mapImageKey!: string;

	@ApiProperty({
		description: "생성 일시",
		example: "2025-01-15T10:30:00.000Z",
	})
	createdAt!: string;
}

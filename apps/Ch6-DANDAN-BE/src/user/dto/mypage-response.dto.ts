import { ApiProperty } from "@nestjs/swagger";

/**
 * 마이페이지 유저 정보 DTO
 */
export class MyPageUserDto {
	@ApiProperty({
		description: "프로필 이미지 URL",
		example: "https://storage.example.com/profiles/user-123.jpg",
		nullable: true,
	})
	profileUrl!: string | null;

	@ApiProperty({
		description: "사용자 이름",
		example: "산책러",
	})
	userName!: string;

	@ApiProperty({
		description: "총 우승 횟수",
		example: 3,
	})
	userVictoryCnt!: number;

	@ApiProperty({
		description: "개인 총 점수 (누적)",
		example: 245,
	})
	userTotalScore!: number;

	@ApiProperty({
		description: "현재 속한 팀 이름",
		example: "백팀",
	})
	userTeam!: string;
}

/**
 * 이번주 활동 정보 DTO
 */
export class CurrentWeekActivityDto {
	@ApiProperty({
		description: "이번주 내 점수",
		example: 42,
	})
	userWeekScore!: number;

	@ApiProperty({
		description: "팀 내 순위",
		example: 7,
	})
	ranking!: number;

	@ApiProperty({
		description: "이번주 총 산책 거리 (km)",
		example: 12.5,
	})
	totalDistanceKm!: number;

	@ApiProperty({
		description: "주차 번호",
		example: 5,
	})
	weekIndex!: number;

	@ApiProperty({
		description: "이번주차 시작일 (ISO 8601)",
		example: "2025-11-03T00:00:00.000Z",
	})
	startDate!: string;

	@ApiProperty({
		description: "이번주차 종료일 (ISO 8601)",
		example: "2025-11-10T00:00:00.000Z",
	})
	endDate!: string;
}

/**
 * 마이페이지 응답 DTO
 */
export class MyPageResponseDto {
	@ApiProperty({
		description: "유저 정보",
		type: MyPageUserDto,
	})
	user!: MyPageUserDto;

	@ApiProperty({
		description: "이번주 활동 정보 (현재 진행 중인 기간이 없으면 null)",
		type: CurrentWeekActivityDto,
		nullable: true,
	})
	currentWeekActivity!: CurrentWeekActivityDto | null;

	constructor(data: {
		user: MyPageUserDto;
		currentWeekActivity: CurrentWeekActivityDto | null;
	}) {
		this.user = data.user;
		this.currentWeekActivity = data.currentWeekActivity;
	}
}

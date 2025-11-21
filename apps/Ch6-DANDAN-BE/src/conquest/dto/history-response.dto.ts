import { PaginationResponseDto } from "@common/dto";
import { ApiProperty } from "@nestjs/swagger";

/**
 * 현재 주차 히스토리 DTO
 */
export class CurrentWeekHistoryDto {
	@ApiProperty({
		description: "정복전 주기 ID",
		example: "123e4567-e89b-12d3-a456-426614174000",
	})
	periodId!: string;

	@ApiProperty({
		description: "이번주 내 점수 (주간별 총 획득량)",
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
		description: "시작일 (ISO 8601)",
		example: "2025-11-03T00:00:00.000Z",
	})
	startDate!: string;

	@ApiProperty({
		description: "종료일 (ISO 8601)",
		example: "2025-11-10T00:00:00.000Z",
	})
	endDate!: string;

	@ApiProperty({
		description: "내가 속한 팀 이름",
		example: "백팀",
	})
	userTeam!: string;
}

/**
 * 과거 주차 히스토리 DTO
 */
export class PastWeekHistoryDto {
	@ApiProperty({
		description: "정복전 주기 ID",
		example: "123e4567-e89b-12d3-a456-426614174000",
	})
	periodId!: string;

	@ApiProperty({
		description: "과거 주간별 점수 (주간별 총 획득량)",
		example: 58,
	})
	weekScore!: number;

	@ApiProperty({
		description: "과거 주간별 순위 (팀 내 순위)",
		example: 3,
	})
	rank!: number;

	@ApiProperty({
		description: "해당 주차 총 산책 거리 (km)",
		example: 15.3,
	})
	totalDistanceKm!: number;

	@ApiProperty({
		description: "주차 번호",
		example: 4,
	})
	weekIndex!: number;

	@ApiProperty({
		description: "시작일 (ISO 8601)",
		example: "2025-10-27T00:00:00.000Z",
	})
	startDate!: string;

	@ApiProperty({
		description: "종료일 (ISO 8601)",
		example: "2025-11-03T00:00:00.000Z",
	})
	endDate!: string;

	@ApiProperty({
		description: "내가 속했던 팀 이름",
		example: "청팀",
	})
	teamAtPeriod!: string;

	@ApiProperty({
		description: "정복 지도 이미지 URL (지도가 없으면 null)",
		example: "https://storage.example.com/maps/period-1/user-123.png",
		nullable: true,
	})
	mapImageUrl!: string | null;
}

/**
 * 시즌 히스토리 응답 DTO
 */
export class HistoryResponseDto {
	@ApiProperty({
		description: "현재 진행 중인 주차 정보 (진행 중인 기간이 없으면 null)",
		type: CurrentWeekHistoryDto,
		nullable: true,
	})
	currentWeek!: CurrentWeekHistoryDto | null;

	@ApiProperty({
		description: "과거 주차 히스토리 (페이지네이션 적용, 최신순)",
		type: () => PaginationResponseDto,
	})
	pastWeeks!: PaginationResponseDto<PastWeekHistoryDto>;

	constructor(data: {
		currentWeek: CurrentWeekHistoryDto | null;
		pastWeeks: PaginationResponseDto<PastWeekHistoryDto>;
	}) {
		this.currentWeek = data.currentWeek;
		this.pastWeeks = data.pastWeeks;
	}
}

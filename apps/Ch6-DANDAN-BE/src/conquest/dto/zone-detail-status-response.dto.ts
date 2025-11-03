import { ApiProperty } from "@nestjs/swagger";
import type { TeamScoreDto } from "./zone-conquest-status-response.dto";

/**
 * 구역 상세 정보 DTO
 */
export class ZoneDetailDto {
	@ApiProperty({
		description: "구역 ID",
		example: 1,
	})
	zoneId!: number;

	@ApiProperty({
		description: "구역명",
		example: "상생숲길 1-4",
	})
	zoneName!: string;

	@ApiProperty({
		description: "표시 순서",
		example: 1,
	})
	zoneOrder!: number;

	@ApiProperty({
		description: "구간 거리 (km)",
		example: 1.5,
		nullable: true,
	})
	distanceKm!: number | null;

	@ApiProperty({
		description: "선두 팀 ID (null이면 동점 또는 점수 없음)",
		example: "550e8400-e29b-41d4-a716-446655440000",
		nullable: true,
	})
	leadingTeamId!: string | null;

	@ApiProperty({
		description: "선두 팀 이름",
		example: "white",
		nullable: true,
	})
	leadingTeamName!: string | null;

	@ApiProperty({
		description: "팀별 점수 목록",
		type: "array",
	})
	teamScores!: TeamScoreDto[];
}

/**
 * 구역 상세 상태 조회 응답 DTO
 */
export class ZoneDetailStatusResponseDto {
	@ApiProperty({
		description: "성공 여부",
		example: true,
	})
	success!: boolean;

	@ApiProperty({
		description: "메시지",
		example: "구역 상세 정보를 조회했습니다",
	})
	message!: string;

	@ApiProperty({
		description: "구역 상세 정보",
		type: ZoneDetailDto,
	})
	data!: ZoneDetailDto;

	constructor(data: ZoneDetailDto) {
		this.success = true;
		this.message = "구역 상세 정보를 조회했습니다";
		this.data = data;
	}
}

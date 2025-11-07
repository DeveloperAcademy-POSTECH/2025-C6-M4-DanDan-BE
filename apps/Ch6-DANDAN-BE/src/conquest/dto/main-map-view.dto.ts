import { BaseDto } from "@common/dto";
import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
	IsArray,
	IsInt,
	IsNotEmpty,
	Min,
	ValidateNested,
} from "class-validator";

/**
 * 팀 점령 정보 DTO
 */
export class TeamConquestDto {
	@ApiProperty({
		description: "팀 이름",
		example: "white",
	})
	teamName!: string;

	@ApiProperty({
		description: "팀이 점령한 구역 수",
		example: 8,
	})
	conqueredZones!: number;
}

/**
 * 메인 맵뷰 응답 DTO
 */
export class MainMapViewResponseDto extends BaseDto {
	@ApiProperty({
		description: "팀별 점령 상태 (점령 구역 수 내림차순 정렬)",
		type: [TeamConquestDto],
		example: [
			{ teamName: "white", conqueredZones: 8 },
			{ teamName: "blue", conqueredZones: 7 },
		],
	})
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => TeamConquestDto)
	teams!: TeamConquestDto[];

	@ApiProperty({
		description: "오늘 사용자가 획득한 점수",
		example: 3,
	})
	@IsInt()
	@Min(0)
	userDailyScore!: number;

	@ApiProperty({
		description: "정복전 시작 날짜 (ISO 8601 형식)",
		type: String,
		example: "2025-11-04T05:00:00.000Z",
	})
	@IsNotEmpty()
	startDate!: Date;

	@ApiProperty({
		description: "정복전 종료 날짜 (ISO 8601 형식)",
		type: String,
		example: "2025-11-11T05:00:00.000Z",
	})
	@IsNotEmpty()
	endDate!: Date;
}

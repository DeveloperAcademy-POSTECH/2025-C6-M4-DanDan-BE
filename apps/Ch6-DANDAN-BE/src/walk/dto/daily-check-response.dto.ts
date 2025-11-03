import { BaseDto } from "@common/dto/base.dto";
import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
	IsArray,
	IsBoolean,
	IsInt,
	IsNotEmpty,
	IsPositive,
	IsString,
	Max,
	Min,
	ValidateNested,
} from "class-validator";

/**
 * 개별 구역 체크 상태 DTO
 */
export class ZoneCheckStatusDto {
	@ApiProperty({
		description: "구역 ID",
		example: 1,
	})
	@IsInt()
	@IsPositive()
	@Min(1)
	@Max(15)
	zoneId!: number;

	@ApiProperty({
		description: "구역명",
		example: "상생숲길 1구역",
	})
	@IsString()
	@IsNotEmpty()
	zoneName!: string;

	@ApiProperty({
		description: "구역 표시 순서",
		example: 1,
	})
	@IsInt()
	@IsPositive()
	zoneOrder!: number;

	@ApiProperty({
		description: "산책 완료 여부",
		example: true,
	})
	@IsBoolean()
	isCompleted!: boolean;

	@ApiProperty({
		description: "점수 획득 여부",
		example: false,
	})
	@IsBoolean()
	isScoreAcquired!: boolean;

	@ApiProperty({
		description: "산책은 완료했지만 아직 점수를 획득하지 않은 경우 true",
		example: true,
	})
	@IsBoolean()
	canAcquireScore!: boolean;
}

/**
 * 일일 체크 통계 DTO
 */
export class DailyCheckStatsDto {
	@ApiProperty({
		description: "산책 완료한 구역 수",
		example: 5,
	})
	@IsInt()
	@Min(0)
	@Max(15)
	completed!: number;

	@ApiProperty({
		description: "점수 획득한 구역 수",
		example: 4,
	})
	@IsInt()
	@Min(0)
	@Max(15)
	scoreAcquired!: number;

	@ApiProperty({
		description: "남은 구역 수",
		example: 10,
	})
	@IsInt()
	@Min(0)
	@Max(15)
	remaining!: number;

	@ApiProperty({
		description: "전체 구역 수",
		example: 15,
	})
	@IsInt()
	@Min(15)
	@Max(15)
	total!: number;
}

/**
 * 일일 체크 응답 DTO
 */
export class DailyCheckResponseDto extends BaseDto {
	@ApiProperty({
		description: "체크 날짜 (YYYY-MM-DD)",
		example: "2025-11-03",
	})
	@IsString()
	@IsNotEmpty()
	date!: string;

	@ApiProperty({
		description: "15개 구역의 체크 상태",
		type: [ZoneCheckStatusDto],
	})
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => ZoneCheckStatusDto)
	zones!: ZoneCheckStatusDto[];

	@ApiProperty({
		description: "오늘의 통계",
		type: DailyCheckStatsDto,
	})
	@ValidateNested()
	@Type(() => DailyCheckStatsDto)
	stats!: DailyCheckStatsDto;
}

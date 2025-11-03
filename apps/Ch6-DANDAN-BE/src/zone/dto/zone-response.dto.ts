import { BaseDto } from "@common/dto/base.dto";
import { ApiProperty } from "@nestjs/swagger";
import {
	IsInt,
	IsNotEmpty,
	IsNumber,
	IsOptional,
	IsPositive,
	IsString,
	Max,
	MaxLength,
	Min,
} from "class-validator";

/**
 * 구역 정보 응답 DTO
 */
export class ZoneResponseDto extends BaseDto {
	@ApiProperty({
		description: "구역 ID (1~15)",
		example: 1,
		minimum: 1,
		maximum: 15,
	})
	@IsInt()
	@IsPositive()
	@Min(1)
	@Max(15)
	id!: number;

	@ApiProperty({
		description: "구역명",
		example: "상생숲길 1구역",
		maxLength: 100,
	})
	@IsString()
	@IsNotEmpty()
	@MaxLength(100)
	zoneName!: string;

	@ApiProperty({
		description: "표시 순서",
		example: 1,
		minimum: 1,
	})
	@IsInt()
	@IsPositive()
	@Min(1)
	zoneOrder!: number;

	@ApiProperty({
		description: "시작 지점 위도",
		example: 36.002224,
		required: false,
	})
	@IsOptional()
	@IsNumber()
	startLatitude?: number | null;

	@ApiProperty({
		description: "시작 지점 경도",
		example: 129.315526,
		required: false,
	})
	@IsOptional()
	@IsNumber()
	startLongitude?: number | null;

	@ApiProperty({
		description: "종료 지점 위도",
		example: 36.005124,
		required: false,
	})
	@IsOptional()
	@IsNumber()
	endLatitude?: number | null;

	@ApiProperty({
		description: "종료 지점 경도",
		example: 129.318426,
		required: false,
	})
	@IsOptional()
	@IsNumber()
	endLongitude?: number | null;

	@ApiProperty({
		description: "구간 거리 (km)",
		example: 1.5,
		required: false,
	})
	@IsOptional()
	@IsNumber()
	@IsPositive()
	distanceKm?: number | null;

	@ApiProperty({
		description: "생성 일시",
		type: String,
		example: "2025-10-16T01:26:00.123Z",
	})
	@IsNotEmpty()
	createdAt!: Date;
}

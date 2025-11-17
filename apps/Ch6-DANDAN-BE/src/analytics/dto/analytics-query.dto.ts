import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsDateString, IsNotEmpty, IsOptional, IsUUID } from "class-validator";

/**
 * Analytics 쿼리 공통 DTO
 */
export class AnalyticsQueryDto {
	@ApiProperty({
		description: "정복전 기간 ID",
		example: "550e8400-e29b-41d4-a716-446655440000",
	})
	@IsUUID()
	@IsNotEmpty()
	periodId: string;
}

/**
 * 날짜 범위 쿼리 DTO (특정 기간 분석용)
 */
export class DateRangeQueryDto {
	@ApiProperty({
		description: "시작 날짜 (YYYY-MM-DD)",
		example: "2024-11-14",
	})
	@IsDateString()
	@IsNotEmpty()
	startDate: string;

	@ApiProperty({
		description: "종료 날짜 (YYYY-MM-DD)",
		example: "2024-11-16",
	})
	@IsDateString()
	@IsNotEmpty()
	endDate: string;

	@ApiPropertyOptional({
		description: "정복전 기간 ID (선택)",
		example: "550e8400-e29b-41d4-a716-446655440000",
	})
	@IsUUID()
	@IsOptional()
	periodId?: string;
}

/**
 * 리텐션 일수 쿼리 DTO
 */
export class RetentionQueryDto extends AnalyticsQueryDto {
	@ApiProperty({
		description: "리텐션 일수 (D1, D2, D3...)",
		example: 1,
		default: 1,
	})
	@IsOptional()
	day?: number = 1;
}

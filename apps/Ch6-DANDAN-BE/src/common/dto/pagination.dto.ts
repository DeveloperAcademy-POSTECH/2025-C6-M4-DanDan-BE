import { ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsInt, IsOptional, Max, Min } from "class-validator";

export class PaginationDto {
	@ApiPropertyOptional({
		description: "페이지 번호 (1부터 시작)",
		example: 1,
		minimum: 1,
		default: 1,
	})
	@IsOptional()
	@Transform(({ value }) => parseInt(value, 10))
	@IsInt()
	@Min(1)
	page?: number = 1;

	@ApiPropertyOptional({
		description: "페이지당 항목 수",
		example: 40,
		minimum: 1,
		maximum: 100,
		default: 40,
	})
	@IsOptional()
	@Transform(({ value }) => parseInt(value, 10))
	@IsInt()
	@Min(1)
	@Max(100)
	limit?: number = 40;
}

export class PaginationResponseDto<T> {
	@ApiPropertyOptional({ description: "데이터 목록" })
	data: T[];

	@ApiPropertyOptional({ description: "총 항목 수" })
	total: number;

	@ApiPropertyOptional({ description: "현재 페이지" })
	page: number;

	@ApiPropertyOptional({ description: "페이지당 항목 수" })
	limit: number;

	@ApiPropertyOptional({ description: "총 페이지 수" })
	totalPages: number;

	@ApiPropertyOptional({ description: "다음 페이지 존재 여부" })
	hasNext: boolean;

	@ApiPropertyOptional({ description: "이전 페이지 존재 여부" })
	hasPrev: boolean;
}

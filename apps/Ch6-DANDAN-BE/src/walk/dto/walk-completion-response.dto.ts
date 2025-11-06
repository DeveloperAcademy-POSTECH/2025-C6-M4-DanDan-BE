import { BaseDto } from "@common/dto/base.dto";
import { ApiProperty } from "@nestjs/swagger";
import {
	IsBoolean,
	IsInt,
	IsNotEmpty,
	IsPositive,
	Max,
	Min,
} from "class-validator";

/**
 * 산책 완료 응답 DTO
 */
export class WalkCompletionResponseDto extends BaseDto {
	@ApiProperty({
		description: "구역 ID (1~15)",
		example: 1,
		minimum: 1,
		maximum: 15,
	})
	@IsInt({ message: "구역 ID는 정수여야 합니다." })
	@IsPositive({ message: "구역 ID는 양수여야 합니다." })
	@Min(1, { message: "구역 ID는 최소 1이어야 합니다." })
	@Max(15, { message: "구역 ID는 최대 15여야 합니다." })
	@IsNotEmpty({ message: "구역 ID는 필수입니다." })
	zoneId!: number;

	@ApiProperty({
		description: "점수 획득 가능 여부",
		example: true,
	})
	@IsBoolean()
	@IsNotEmpty()
	canAcquireScore!: boolean;

	@ApiProperty({
		description: "메시지",
		example: "산책을 완료했습니다! 점수를 획득하세요.",
	})
	@IsNotEmpty()
	message!: string;
}

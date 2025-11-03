import { BaseDto } from "@common/dto/base.dto";
import { ApiProperty } from "@nestjs/swagger";
import { IsBoolean, IsNotEmpty, IsUUID } from "class-validator";

/**
 * 산책 완료 응답 DTO
 */
export class WalkCompletionResponseDto extends BaseDto {
	@ApiProperty({
		description: "산책 완료 기록 ID (UUID)",
		example: "550e8400-e29b-41d4-a716-446655440000",
	})
	@IsUUID()
	@IsNotEmpty()
	walkCompletionId!: string;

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

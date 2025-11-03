import { BaseDto } from "@common/dto/base.dto";
import { ApiProperty } from "@nestjs/swagger";
import { IsInt, IsNotEmpty, IsPositive } from "class-validator";

/**
 * 점수 획득 응답 DTO
 */
export class AcquireScoreResponseDto extends BaseDto {
	@ApiProperty({
		description: "획득한 점수",
		example: 1,
	})
	@IsInt()
	@IsPositive()
	points!: number;

	@ApiProperty({
		description: "현재 주기 내 총 점수",
		example: 45,
	})
	@IsInt()
	@IsPositive()
	totalScore!: number;

	@ApiProperty({
		description: "팀 내 순위",
		example: 7,
		required: false,
	})
	@IsInt()
	@IsPositive()
	rankInTeam?: number | null;

	@ApiProperty({
		description: "메시지",
		example: "점수를 획득했습니다!",
	})
	@IsNotEmpty()
	message!: string;
}

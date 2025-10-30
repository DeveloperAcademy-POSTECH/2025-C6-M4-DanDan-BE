import { BaseDto } from "@common/dto";
import { ApiProperty } from "@nestjs/swagger";
import { Exclude } from "class-transformer";
import {
	IsNotEmpty,
	IsOptional,
	IsString,
	MaxLength,
	MinLength,
} from "class-validator";

export class UpdateProfileDto extends BaseDto {
	@ApiProperty({
		description: "사용자 이름",
		example: "산책러",
		minLength: 2,
		maxLength: 50,
	})
	@IsString()
	@IsNotEmpty()
	@MinLength(2, { message: "이름은 최소 2자 이상이어야 합니다." })
	@MaxLength(50, { message: "이름은 최대 50자까지 가능합니다." })
	name!: string;

	/**
	 * 파일은 @UploadedFile 데코레이터로 별도 처리되므로
	 * DTO에서는 유효성 검증 제외
	 */
	@Exclude()
	@IsOptional()
	file?: Express.Multer.File;
}

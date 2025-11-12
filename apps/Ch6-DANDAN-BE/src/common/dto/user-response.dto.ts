import { BaseDto } from "@common/dto/base.dto";
import { ApiProperty } from "@nestjs/swagger";
import {
	IsNotEmpty,
	IsOptional,
	IsString,
	IsUrl,
	IsUUID,
	MaxLength,
} from "class-validator";

export class UserResponseDto extends BaseDto {
	@ApiProperty({
		description: "사용자 ID (UUID)",
		example: "123e4567-e89b-12d3-a456-426614174000",
	})
	@IsUUID()
	id!: string;

	@ApiProperty({
		description: "사용자 이름",
		example: "산책러",
		minLength: 1,
		maxLength: 7,
	})
	@IsString()
	@IsNotEmpty()
	@MaxLength(7, { message: "이름은 최대 7자까지 가능합니다." })
	name: string;

	@ApiProperty({
		description: "프로필 이미지 URL",
		example: "https://example.com/profile.jpg",
		required: false,
	})
	@IsOptional()
	@IsUrl({}, { message: "올바른 URL 형식이 아닙니다." })
	@MaxLength(500)
	profileUrl?: string | null;

	@ApiProperty({
		description: "프로필 이미지 키 (스토리지)",
		example: "profiles/2badaadf-abdb-46ff-823e-cf1834217634.jpg",
		required: false,
	})
	@IsOptional()
	@IsString()
	@MaxLength(500)
	profileImageKey?: string | null;

	// Note: UT를 위한 프로퍼티
	@ApiProperty({
		description: "소속",
		example: "아무개중학교",
		type: "string",
	})
	@IsString()
	@IsOptional()
	belonging?: string;
}

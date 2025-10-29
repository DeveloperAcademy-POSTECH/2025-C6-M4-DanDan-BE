import { ApiProperty } from "@nestjs/swagger";
import {
	IsNotEmpty,
	IsOptional,
	IsString,
	IsUrl,
	MaxLength,
	MinLength,
} from "class-validator";

/**
 * 게스트 회원가입 요청 DTO
 */
export class GuestRegisterDto {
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

	@ApiProperty({
		description: "프로필 이미지 URL (선택)",
		example: "https://example.com/profile.jpg",
		required: false,
	})
	@IsOptional()
	@IsUrl({}, { message: "올바른 URL 형식이 아닙니다." })
	@MaxLength(500)
	profileUrl?: string;

	@ApiProperty({
		description: "플랫폼 정보 (iOS 기기 식별용)",
		example: "iOS 17.2",
		required: false,
	})
	@IsOptional()
	@IsString()
	@MaxLength(100)
	platform?: string;
}

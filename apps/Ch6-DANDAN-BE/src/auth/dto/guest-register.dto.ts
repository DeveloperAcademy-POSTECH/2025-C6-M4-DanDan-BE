import { ApiProperty } from "@nestjs/swagger";
import { IsOptional, IsString, Length, MaxLength } from "class-validator";

export class GuestRegisterDto {
	@ApiProperty({ description: "사용자 이름", example: "산책러" })
	@IsString()
	@Length(1, 256)
	name!: string;

	@ApiProperty({
		description: "프로필 이미지 URL",
		example: "https://example.com/profile.jpg",
		required: false,
	})
	@IsOptional()
	@IsString()
	@MaxLength(256)
	profileUrl?: string;

	@ApiProperty({
		description: "플랫폼",
		example: "ios",
		required: false,
		default: "ios",
	})
	@IsOptional()
	@IsString()
	platform?: string;
}

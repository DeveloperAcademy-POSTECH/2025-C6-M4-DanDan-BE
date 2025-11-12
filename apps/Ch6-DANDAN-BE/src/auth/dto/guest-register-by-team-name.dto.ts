import { ApiProperty } from "@nestjs/swagger";
import { Exclude } from "class-transformer";
import { IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";

/**
 * 팀 이름으로 게스트 회원가입 요청 DTO
 */
export class GuestRegisterByTeamNameDto {
	@ApiProperty({
		description: "사용자 이름",
		example: "산책러",
		minLength: 1,
		maxLength: 7,
	})
	@IsString()
	@IsNotEmpty()
	@MaxLength(7, { message: "이름은 최대 7자까지 가능합니다." })
	name!: string;

	@ApiProperty({
		description: "팀 이름",
		type: "string",
		example: "백팀",
	})
	@IsNotEmpty()
	@IsString()
	teamName!: string;

	/**
	 * 파일은 @UploadedFile 데코레이터로 별도 처리되므로
	 * DTO에서는 유효성 검증 제외
	 */
	@Exclude()
	@IsOptional()
	file?: Express.Multer.File;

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

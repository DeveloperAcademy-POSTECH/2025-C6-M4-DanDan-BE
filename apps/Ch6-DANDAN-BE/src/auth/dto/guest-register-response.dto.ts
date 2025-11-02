import { BaseDto } from "@common/dto";
import { UserResponseDto } from "@common/dto/user-response.dto";
import { ApiProperty } from "@nestjs/swagger";

export class AuthTokensDto extends BaseDto {
	@ApiProperty({
		description: "액세스 토큰",
		example:
			"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c",
	})
	accessToken!: string;

	@ApiProperty({
		description: "리프레시 토큰",
		example:
			"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c",
	})
	refreshToken!: string;
}

export class guestRegisterResponseDto extends BaseDto {
	@ApiProperty({
		description: "회원가입된 사용자 정보",
		example: {
			id: "550e8400-e29b-41d4-a716-446655440000",
			name: "산책러",
			profileUrl: "https://example.com/profiles/image.jpg",
			profileImageKey: "profiles/image.jpg",
		},
	})
	user: UserResponseDto;

	@ApiProperty({
		description: "액세스 토큰",
		example:
			"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c",
	})
	accessToken!: string;

	@ApiProperty({
		description: "리프레시 토큰",
		example:
			"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c",
	})
	refreshToken!: string;
}

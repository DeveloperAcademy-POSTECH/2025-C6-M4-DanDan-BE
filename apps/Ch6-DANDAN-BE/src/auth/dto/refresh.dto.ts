import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString } from "class-validator";

/**
 * 토큰 갱신 요청 DTO
 */
export class RefreshDto {
	@ApiProperty({
		description: "Refresh Token (JWT)",
		example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
	})
	@IsString()
	@IsNotEmpty()
	refreshToken!: string;
}

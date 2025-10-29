import { ApiProperty } from "@nestjs/swagger";
import { IsString, Length } from "class-validator";

export class RefreshDto {
	@ApiProperty({ description: "리프레시 토큰(JWT)" })
	@IsString()
	@Length(10, 1000)
	refreshToken!: string;
}

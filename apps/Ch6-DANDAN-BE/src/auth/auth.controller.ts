import { Public } from "@common/decorator";
import { Body, Controller, Post } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { AuthService } from "./auth.service";
import { GuestRegisterDto } from "./dto/guest-register.dto";
import { RefreshDto } from "./dto/refresh.dto";

class AuthTokensDto {
	accessToken!: string;
	refreshToken!: string;
}

class RegisterResponseDto extends AuthTokensDto {
	user!: any; // Swagger 단순화를 위해 any, 실제 앱에서는 User 응답 DTO 구성 권장
}

@ApiTags("auth")
@Controller("auth")
export class AuthController {
	constructor(private readonly auth: AuthService) {}

	@Public()
	@Post("guest/register")
	@ApiOperation({ summary: "게스트 회원 등록 및 토큰 발급" })
	async registerGuest(
		@Body() dto: GuestRegisterDto,
	): Promise<RegisterResponseDto> {
		console.debug("start - registerGuest: ", JSON.stringify(dto));
		const { user, accessToken, refreshToken } =
			await this.auth.registerGuest(dto);
		console.debug("end - registerGuest: ", { user, accessToken, refreshToken });

		return { user, accessToken, refreshToken };
	}

	@Public()
	@Post("guest/refresh")
	@ApiOperation({
		summary: "리프레시 토큰으로 액세스/리프레시 토큰 재발급(회전)",
	})
	async refresh(@Body() dto: RefreshDto): Promise<AuthTokensDto> {
		const { accessToken, refreshToken } = await this.auth.refresh(
			dto.refreshToken,
		);
		return { accessToken, refreshToken };
	}
}

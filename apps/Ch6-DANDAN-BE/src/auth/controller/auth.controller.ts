import { Public } from "@common/decorator";
import { profileFilePipe } from "@common/pipe/profile-file.pipe";
import {
	Body,
	Controller,
	Post,
	UploadedFile,
	UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
	StorageService,
	UploadResult,
} from "@/storage/service/storage.service";
import { GuestRegisterDto } from "../dto/guest-register.dto";
import { RefreshDto } from "../dto/refresh.dto";
import { AuthService } from "../service/auth.service";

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
	constructor(
		private readonly authService: AuthService,
		private readonly storageUploadService: StorageService,
	) {}

	@Public()
	@Post("guest/register")
	@ApiOperation({
		summary: "게스트 회원 등록 및 프로필 사진 업로드",
		description:
			"게스트 사용자를 등록하고 프로필 이미지를 업로드한 후 Access/Refresh 토큰을 발급합니다.",
	})
	@ApiConsumes("multipart/form-data")
	@UseInterceptors(FileInterceptor("file"))
	@ApiBody({
		description: "게스트 회원가입 정보 및 프로필 이미지",
		schema: {
			type: "object",
			properties: {
				file: {
					type: "string",
					format: "binary",
					description: "프로필 이미지 파일 (최대 5MB)",
				},
				name: {
					type: "string",
					description: "사용자 이름 (2-50자)",
					example: "산책러",
					minLength: 2,
					maxLength: 50,
				},
			},
			required: ["name"],
		},
	})
	async registerGuest(
		@Body() dto: GuestRegisterDto,
		@UploadedFile(profileFilePipe)
		file?: Express.Multer.File,
	): Promise<RegisterResponseDto> {
		let input: {
			name: string;
			profileData?: { profileUrl: string; profileImageKey: string };
		} = { name: dto.name };

		// 1. 프로필 이미지를 SeaweedFS의 profiles 폴더에 업로드
		let uploadResult: UploadResult | undefined;
		if (file) {
			uploadResult = await this.storageUploadService.uploadFile(
				file,
				"profiles/",
			);
			input = {
				...input,
				profileData: {
					profileUrl: uploadResult.url,
					profileImageKey: uploadResult.key,
				},
			};
		}

		// 2. 게스트 사용자 등록 (업로드된 프로필 URL 포함)
		const { user, accessToken, refreshToken } =
			await this.authService.registerGuest(input);

		return { user, accessToken, refreshToken };
	}

	@Public()
	@Post("guest/refresh")
	@ApiOperation({
		summary: "리프레시 토큰으로 액세스/리프레시 토큰 재발급(회전)",
	})
	async refresh(@Body() dto: RefreshDto): Promise<AuthTokensDto> {
		const { accessToken, refreshToken } = await this.authService.refresh(
			dto.refreshToken,
		);
		return { accessToken, refreshToken };
	}
}

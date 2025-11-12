import {
	AuthTokensDto,
	guestRegisterResponseDto,
} from "@auth/dto/guest-register-response.dto";
import { CreateUserVO } from "@auth/vo/create-user.vo";
import { Public } from "@common/decorator";
import {
	ApiErrorResponseData,
	ApiOkResponseData,
} from "@common/decorator/swagger-response.decorator";
import { UserResponseDto } from "@common/dto/user-response.dto";
import { profileFilePipe } from "@common/pipe/profile-file.pipe";
import { ConquestService } from "@conquest/service/conquest.service";
import {
	BadRequestException,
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
import { GuestRegisterByTeamNameDto } from "../dto/guest-register-by-team-name.dto";
import { RefreshDto } from "../dto/refresh.dto";
import { AuthService } from "../service/auth.service";

@ApiTags("인증")
@Controller("auth")
export class AuthController {
	constructor(
		private readonly conquestService: ConquestService,
		private readonly authService: AuthService,
		private readonly storageUploadService: StorageService,
	) {}

	@Public()
	@Post("guest/register")
	@ApiConsumes("multipart/form-data")
	@UseInterceptors(FileInterceptor("file"))
	@ApiOperation({
		summary: "게스트 회원 등록 및 프로필 사진 업로드",
		description:
			"게스트 사용자를 등록하고 프로필 이미지를 업로드한 후 Access/Refresh 토큰을 발급합니다.",
		deprecated: true,
	})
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
					description: "사용자 이름 (1-7자)",
					example: "산책러",
					minLength: 1,
					maxLength: 7,
				},
				teamId: {
					type: "string",
					description: "사용자 팀 id",
					example: "123e4567-e89b-12d3-a456-426614174000",
				},
			},
			required: ["name", "teamId"],
		},
	})
	@ApiOkResponseData(guestRegisterResponseDto, "게스트 회원 등록 성공")
	@ApiErrorResponseData(
		400,
		"잘못된 요청",
		"VALIDATION_ERROR",
		"이름은 1-7자 사이여야 하며, 이미지는 5MB 이하여야 합니다.",
	)
	@ApiErrorResponseData(
		400,
		"팀 존재하지 않음",
		"TEAM_NOT_FOUND",
		"존재하지 않는 팀입니다.",
	)
	@ApiErrorResponseData(
		500,
		"서버 오류",
		"INTERNAL_SERVER_ERROR",
		"회원 등록 중 오류가 발생했습니다.",
	)
	async registerGuest(
		@Body() dto: GuestRegisterDto,
		@UploadedFile(profileFilePipe)
		file?: Express.Multer.File,
	): Promise<guestRegisterResponseDto> {
		let input: CreateUserVO = { name: dto.name, isGuest: true };

		if (!(await this.conquestService.isTeamExist(dto.teamId))) {
			throw new BadRequestException("존재하지 않는 팀입니다.");
		}

		// 1. 프로필 이미지를 SeaweedFS의 profiles 폴더에 업로드
		// note: 확정적으로 유저가 생성된 후에 등록하기를 원하면 순서를 바꿔야함.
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

		// 현재 Period 조회 및 팀 배정
		try {
			const currentPeriod = await this.conquestService.getCurrentPeriod();
			await this.conquestService.assignTeamToUserInPeriod(
				user.id,
				dto.teamId,
				currentPeriod.id,
			);
		} catch (error) {
			// Period가 없거나 팀 배정 실패해도 회원가입은 진행
			console.warn("팀 배정 실패 (Period 없거나 팀 없음):", error.message);
		}

		return new guestRegisterResponseDto({
			accessToken,
			refreshToken,
			user: new UserResponseDto({
				id: user.id,
				name: user.name,
				profileUrl: user.profileUrl,
				profileImageKey: user.profileImageKey,
			}),
		});
	}

	@Public()
	@Post("guest/register/by-team-name")
	@ApiConsumes("multipart/form-data")
	@UseInterceptors(FileInterceptor("file"))
	@ApiOperation({
		summary: "팀 이름으로 게스트 회원 등록 및 프로필 사진 업로드",
		description:
			"팀 이름(teamName)을 받아 해당 팀에 게스트 사용자를 등록하고 프로필 이미지를 업로드한 후 Access/Refresh 토큰을 발급합니다.",
	})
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
					description: "사용자 이름 (1-7자)",
					example: "산책러",
					minLength: 1,
					maxLength: 7,
				},
				teamName: {
					type: "string",
					description: "팀 이름 (예: 백팀, 청팀)",
					example: "백팀",
				},
				belonging: {
					type: "string",
					description: "소속",
					example: "강서고등학교",
				},
			},
			required: ["name", "teamName"],
		},
	})
	@ApiOkResponseData(guestRegisterResponseDto, "게스트 회원 등록 성공")
	@ApiErrorResponseData(
		400,
		"잘못된 요청",
		"VALIDATION_ERROR",
		"이름은 1-7자 사이여야 하며, 이미지는 5MB 이하여야 합니다.",
	)
	@ApiErrorResponseData(
		404,
		"팀 존재하지 않음",
		"TEAM_NOT_FOUND",
		"존재하지 않는 팀입니다.",
	)
	@ApiErrorResponseData(
		500,
		"서버 오류",
		"INTERNAL_SERVER_ERROR",
		"회원 등록 중 오류가 발생했습니다.",
	)
	async registerGuestByTeamName(
		@Body() dto: GuestRegisterByTeamNameDto,
		@UploadedFile(profileFilePipe)
		file?: Express.Multer.File,
	): Promise<guestRegisterResponseDto> {
		let input: CreateUserVO = {
			name: dto.name,
			belonging: dto.belonging ?? null,
			isGuest: true,
		};

		// 1. 팀 이름으로 팀 조회 (없으면 NotFoundException 발생)
		const team = await this.conquestService.getTeamByName(dto.teamName);

		// 2. 프로필 이미지를 SeaweedFS의 profiles 폴더에 업로드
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

		// 3. 게스트 사용자 등록 (업로드된 프로필 URL 포함)
		const { user, accessToken, refreshToken } =
			await this.authService.registerGuest(input);

		// 4. 현재 Period 조회 및 팀 배정
		try {
			const currentPeriod = await this.conquestService.getCurrentPeriod();
			await this.conquestService.assignTeamToUserInPeriod(
				user.id,
				team.id,
				currentPeriod.id,
			);
		} catch (error) {
			// Period가 없거나 팀 배정 실패해도 회원가입은 진행
			console.warn("팀 배정 실패 (Period 없거나 팀 없음):", error.message);
		}

		return new guestRegisterResponseDto({
			accessToken,
			refreshToken,
			user: new UserResponseDto({
				id: user.id,
				name: user.name,
				belonging: user.belonging,
				profileUrl: user.profileUrl,
				profileImageKey: user.profileImageKey,
			}),
		});
	}

	@Public()
	@Post("guest/refresh")
	@ApiOperation({
		summary: "리프레시 토큰으로 액세스/리프레시 토큰 재발급(회전)",
	})
	@ApiOkResponseData(AuthTokensDto, "토큰 재발급 성공")
	@ApiErrorResponseData(
		401,
		"인증 실패",
		"INVALID_REFRESH_TOKEN",
		"유효하지 않거나 만료된 리프레시 토큰입니다.",
	)
	@ApiErrorResponseData(
		500,
		"서버 오류",
		"INTERNAL_SERVER_ERROR",
		"토큰 재발급 중 오류가 발생했습니다.",
	)
	async refresh(@Body() dto: RefreshDto): Promise<AuthTokensDto> {
		const { accessToken, refreshToken } = await this.authService.refresh(
			dto.refreshToken,
		);
		return new AuthTokensDto({ accessToken, refreshToken });
	}
}

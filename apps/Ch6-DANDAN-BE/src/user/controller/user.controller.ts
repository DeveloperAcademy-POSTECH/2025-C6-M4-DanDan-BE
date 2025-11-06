import { CurrentUser } from "@common/decorator/current-user.decorator";
import {
	ApiErrorResponseData,
	ApiOkResponseData,
} from "@common/decorator/swagger-response.decorator";
import { UserResponseDto } from "@common/dto/user-response.dto";
import { JwtAuthGuard } from "@common/guard/jwt-auth.guard";
import { profileFilePipe } from "@common/pipe/profile-file.pipe";
import {
	Body,
	Controller,
	Delete,
	Get,
	Param,
	Put,
	UploadedFile,
	UseGuards,
	UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
	ApiBearerAuth,
	ApiBody,
	ApiConsumes,
	ApiOperation,
	ApiTags,
} from "@nestjs/swagger";
import { MyPageResponseDto } from "@user/dto/mypage-response.dto";
import { UpdateProfileDto } from "@user/dto/update-profile.dto";
import { UserService } from "@user/service/user.service";
import { StorageService } from "@/storage/service/storage.service";

@ApiTags("user")
@ApiBearerAuth("access-token")
@Controller("user")
export class UserController {
	constructor(
		private readonly userService: UserService,
		private readonly storageService: StorageService,
	) {}

	@Put(":userId/profileImage")
	@ApiOperation({
		summary: "프로필 정보 및 사진 업데이트",
		description:
			"사용자의 프로필 정보(이름)를 수정하고, 선택적으로 프로필 이미지를 업로드합니다. 기존 프로필 이미지가 있는 경우 삭제됩니다.",
	})
	@ApiConsumes("multipart/form-data")
	@UseInterceptors(FileInterceptor("file"))
	@ApiBody({
		description: "프로필 수정 정보 및 프로필 이미지",
		schema: {
			type: "object",
			properties: {
				file: {
					type: "string",
					format: "binary",
					description: "프로필 이미지 파일 (최대 5MB, 선택사항)",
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
	@ApiOkResponseData(UserResponseDto, "프로필 업데이트 성공")
	@ApiErrorResponseData(
		400,
		"잘못된 요청",
		"VALIDATION_ERROR",
		"이름은 2-50자 사이여야 하며, 이미지는 5MB 이하여야 합니다.",
	)
	@ApiErrorResponseData(
		401,
		"인증 실패",
		"UNAUTHORIZED",
		"인증되지 않은 사용자입니다.",
	)
	@ApiErrorResponseData(
		404,
		"사용자를 찾을 수 없음",
		"USER_NOT_FOUND",
		"해당 사용자를 찾을 수 없습니다.",
	)
	@ApiErrorResponseData(
		500,
		"서버 오류",
		"INTERNAL_SERVER_ERROR",
		"프로필 업데이트 중 오류가 발생했습니다.",
	)
	async updateUserProfile(
		@Param("userId") userId: string,
		@Body() dto: UpdateProfileDto,
		@UploadedFile(profileFilePipe) file?: Express.Multer.File,
	) {
		const user = await this.userService.findById(userId);
		const userUpdate = {
			name: dto.name,
			profileData: {
				profileUrl: user.profileUrl,
				profileImageKey: user.profileImageKey,
			},
		};
		if (file) {
			// 기존 프로필 이미지가 있으면 삭제
			if (user.profileImageKey) {
				await this.storageService.deleteFile(user.profileImageKey);
			}

			// 새 프로필 이미지 업로드
			const uploadResult = await this.storageService.uploadFile(
				file,
				"profiles/",
			);
			userUpdate.profileData.profileUrl = uploadResult.url;
			userUpdate.profileData.profileImageKey = uploadResult.key;
		}

		// 프로필 업데이트
		const updatedUser = await this.userService.updateProfile(
			userId,
			userUpdate,
		);
		return new UserResponseDto({
			id: updatedUser.id,
			name: updatedUser.name,
			profileUrl: updatedUser.profileUrl,
			profileImageKey: updatedUser.profileImageKey,
		});
	}

	@Delete(":userId/profileImage")
	@ApiOperation({
		summary: "프로필 이미지 삭제",
		description:
			"사용자의 프로필 이미지를 삭제합니다. 스토리지에서 파일을 삭제하고 DB의 프로필 URL 정보를 null로 설정합니다.",
	})
	@ApiOkResponseData(UserResponseDto, "프로필 이미지 삭제 성공")
	@ApiErrorResponseData(
		401,
		"인증 실패",
		"UNAUTHORIZED",
		"인증되지 않은 사용자입니다.",
	)
	@ApiErrorResponseData(
		404,
		"사용자를 찾을 수 없음",
		"USER_NOT_FOUND",
		"해당 사용자를 찾을 수 없습니다.",
	)
	@ApiErrorResponseData(
		500,
		"서버 오류",
		"INTERNAL_SERVER_ERROR",
		"프로필 이미지 삭제 중 오류가 발생했습니다.",
	)
	async deleteUserProfileImage(@Param("userId") userId: string) {
		const user = await this.userService.findById(userId);
		if (user.profileImageKey) {
			await this.storageService.deleteFile(user.profileImageKey);
		}

		const updatedUser = await this.userService.updateProfile(userId, {
			name: user.name,
			profileData: {
				profileUrl: null,
				profileImageKey: null,
			},
		});

		return new UserResponseDto({
			id: updatedUser.id,
			name: updatedUser.name,
			profileUrl: updatedUser.profileUrl,
			profileImageKey: updatedUser.profileImageKey,
		});
	}

	@Get("mypage")
	@UseGuards(JwtAuthGuard)
	@ApiOperation({
		summary: "마이페이지 정보 조회",
		description:
			"현재 로그인한 유저의 프로필 정보 및 이번주 활동 정보를 조회합니다. 현재 진행 중인 기간이 없으면 currentWeekActivity는 null입니다.",
	})
	@ApiOkResponseData(MyPageResponseDto, "마이페이지 조회 성공")
	@ApiErrorResponseData(
		401,
		"인증 실패",
		"UNAUTHORIZED",
		"인증되지 않은 사용자입니다.",
	)
	@ApiErrorResponseData(
		404,
		"사용자를 찾을 수 없음",
		"USER_NOT_FOUND",
		"해당 사용자를 찾을 수 없습니다.",
	)
	@ApiErrorResponseData(
		500,
		"서버 오류",
		"INTERNAL_SERVER_ERROR",
		"마이페이지 조회 중 오류가 발생했습니다.",
	)
	async getMyPage(
		@CurrentUser() user: { id: string },
	): Promise<MyPageResponseDto> {
		return await this.userService.getMyPage(user.id);
	}
}

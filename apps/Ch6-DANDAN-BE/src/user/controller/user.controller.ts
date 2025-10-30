import { profileFilePipe } from "@common/pipe/profile-file.pipe";
import {
	Body,
	Controller,
	Delete,
	Param,
	Put,
	UploadedFile,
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
		return await this.userService.updateProfile(userId, userUpdate);
	}

	@Delete(":userId/profileImage")
	async deleteUserProfileImage(@Param("userId") userId: string) {
		const user = await this.userService.findById(userId);
		if (user.profileImageKey) {
			await this.storageService.deleteFile(user.profileImageKey);
		}

		return await this.userService.updateProfile(userId, {
			name: user.name,
			profileData: {
				profileUrl: null,
				profileImageKey: null,
			},
		});
	}
}

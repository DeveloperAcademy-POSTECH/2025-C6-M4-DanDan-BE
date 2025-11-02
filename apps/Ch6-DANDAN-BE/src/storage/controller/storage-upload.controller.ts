import { CurrentUser } from "@common/decorator/current-user.decorator";
import { Public } from "@common/decorator/public.decorator";
import {
	ApiErrorResponseData,
	ApiOkResponseData,
} from "@common/decorator/swagger-response.decorator";
import { profileFilePipe } from "@common/pipe/profile-file.pipe";
import {
	Controller,
	Post,
	UploadedFile,
	UploadedFiles,
	UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor, FilesInterceptor } from "@nestjs/platform-express";
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Multer } from "multer";
import { UploadResponseDto } from "../dto";
import { StorageService } from "../service/storage.service";

/**
 * 파일 업로드 컨트롤러
 * - 프로필 이미지 업로드 (단일, 조건부 인증)
 * - 산책 사진 업로드 (다중, JWT 인증 필수)
 */
@ApiTags("Storage")
@Controller("storage/upload")
export class StorageUploadController {
	constructor(private readonly storageUploadService: StorageService) {}

	/**
	 * 프로필 이미지 업로드 (조건부 인증)
	 * - 게스트 등록 시: @Public() 적용으로 인증 불필요
	 * - 프로필 변경 시: JWT 인증 필요 (기본값)
	 */
	@Public()
	@Post("profile")
	@ApiOperation({
		summary: "프로필 이미지 업로드",
		description:
			"사용자 프로필 이미지를 업로드합니다. 게스트 등록 시 인증 불필요, 프로필 변경 시 JWT 인증 필요.",
	})
	@ApiConsumes("multipart/form-data")
	@ApiBody({
		description: "업로드할 프로필 이미지 파일",
		schema: {
			type: "object",
			properties: {
				file: {
					type: "string",
					format: "binary",
					description: "이미지 파일 (png, jpeg, jpg, webp만 허용, 최대 5MB)",
				},
			},
			required: ["file"],
		},
	})
	@ApiOkResponseData(UploadResponseDto, "프로필 이미지 업로드 성공")
	@ApiErrorResponseData(
		400,
		"잘못된 요청",
		"VALIDATION_ERROR",
		"잘못된 파일 형식 또는 크기 초과 (이미지만 허용, 최대 5MB)",
	)
	@ApiErrorResponseData(
		500,
		"서버 오류",
		"INTERNAL_SERVER_ERROR",
		"파일 업로드 중 오류가 발생했습니다.",
	)
	@UseInterceptors(FileInterceptor("file"))
	async uploadProfile(
		@UploadedFile(profileFilePipe)
		file: Express.Multer.File,
	): Promise<UploadResponseDto> {
		const result = await this.storageUploadService.uploadFile(
			file,
			"profiles/",
		);

		return {
			message: "프로필 이미지 업로드 성공",
			data: result,
		};
	}

	/**
	 * 산책 사진 업로드 (JWT 인증 필수)
	 * - 다중 파일 업로드 (최대 10개)
	 * - 각 파일 최대 5MB
	 */
	@Post("walk-photos")
	@ApiOperation({
		summary: "산책 사진 업로드",
		description:
			"산책한 철길숲의 사진을 업로드합니다. JWT 인증 필수. 최대 10개 파일, 각 5MB 제한.",
	})
	@ApiConsumes("multipart/form-data")
	@ApiBody({
		description: "업로드할 산책 사진 파일들",
		schema: {
			type: "object",
			properties: {
				files: {
					type: "array",
					items: {
						type: "string",
						format: "binary",
					},
					description:
						"이미지 파일들 (png, jpeg, jpg, webp만 허용, 각 최대 5MB)",
					maxItems: 10,
				},
			},
			required: ["files"],
		},
	})
	@ApiOkResponseData(UploadResponseDto, "산책 사진 업로드 성공")
	@ApiErrorResponseData(
		400,
		"잘못된 요청",
		"VALIDATION_ERROR",
		"잘못된 파일 형식, 크기 초과 또는 파일 개수 초과 (최대 10개)",
	)
	@ApiErrorResponseData(
		401,
		"인증 실패",
		"UNAUTHORIZED",
		"인증되지 않은 사용자 (JWT 토큰 필요)",
	)
	@ApiErrorResponseData(
		500,
		"서버 오류",
		"INTERNAL_SERVER_ERROR",
		"파일 업로드 중 오류가 발생했습니다.",
	)
	@UseInterceptors(FilesInterceptor("files", 10)) // 최대 10개 파일
	async uploadWalkPhotos(
		@UploadedFiles(profileFilePipe)
		files: Express.Multer.File[],
		@CurrentUser() _user: { id: string; name: string },
	): Promise<UploadResponseDto> {
		const results = await this.storageUploadService.uploadFiles(
			files,
			"walks/",
		);

		return {
			message: `${results.length}개의 산책 사진 업로드 성공`,
			data: results,
		};
	}
}

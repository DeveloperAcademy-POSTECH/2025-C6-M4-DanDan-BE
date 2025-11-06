import * as path from "node:path";
import {
	DeleteObjectCommand,
	PutObjectCommand,
	S3Client,
} from "@aws-sdk/client-s3";
import storageCfg from "@config/file-storage.config";
import { Inject, Injectable } from "@nestjs/common";
import { ConfigType } from "@nestjs/config";
import type { Multer } from "multer";
import { v4 as uuidv4 } from "uuid";
import { S3_CLIENT } from "../constant/s3.constants";

/**
 * 파일 업로드 결과 타입
 */
export interface UploadResult {
	/** S3 객체 키 (파일 식별자, 삭제 시 사용) */
	key: string;
	/** 클라이언트가 접근 가능한 전체 URL */
	url: string;
	/** 버킷 이름 */
	bucket: string;
	/** ETag (파일 무결성 검증용) */
	etag?: string;
}

/**
 * 파일 업로드/삭제 전용 서비스
 * - 단일 책임 원칙(SRP) 준수: 파일 업로드/삭제 로직만 담당
 * - 프로필 이미지(단일) 및 산책 사진(다중) 업로드 지원
 */
@Injectable()
export class StorageService {
	constructor(
		@Inject(S3_CLIENT) private readonly s3: S3Client,
		@Inject(storageCfg.KEY)
		private readonly storageConfig: ConfigType<typeof storageCfg>,
	) {}

	/**
	 * 단일 파일을 SeaweedFS에 업로드합니다.
	 * @param file Express.Multer.File 객체
	 * @param folder 버킷 내 폴더 경로 (예: 'profiles/', 'walks/')
	 * @returns 업로드 결과 (key, url, bucket, etag)
	 */
	async uploadFile(
		file: Express.Multer.File,
		folder = "",
	): Promise<UploadResult> {
		// 고유한 파일명 생성 (UUID + 확장자)
		const fileExtension = path.extname(file.originalname);
		const uniqueFileName = `${uuidv4()}${fileExtension}`;
		const key = folder ? `${folder}${uniqueFileName}` : uniqueFileName;

		const command = new PutObjectCommand({
			Bucket: this.storageConfig.bucket,
			Key: key,
			Body: file.buffer,
			ContentType: file.mimetype,
			// 메타데이터: 원본 파일명, 업로드 시간 저장
			Metadata: {
				originalName: Buffer.from(file.originalname, "utf-8").toString(
					"base64",
				), // 한글 파일명 안전 처리
				uploadedAt: new Date().toISOString(),
			},
		});

		const result = await this.s3.send(command);

		// 외부 클라이언트가 접근 가능한 공개 URL 생성
		// forcePathStyle=true를 고려하여 path 형식으로 생성
		const url = `${this.storageConfig.publicUrl}/${this.storageConfig.bucket}/${key}`;

		return {
			key,
			url,
			bucket: this.storageConfig.bucket,
			etag: result.ETag,
		};
	}

	/**
	 * 여러 파일을 한 번에 업로드합니다.
	 * @param files Express.Multer.File 배열
	 * @param folder 버킷 내 폴더 경로
	 * @returns 업로드 결과 배열
	 */
	async uploadFiles(
		files: Express.Multer.File[],
		folder = "",
	): Promise<UploadResult[]> {
		// 병렬 업로드로 성능 최적화
		return Promise.all(files.map((file) => this.uploadFile(file, folder)));
	}

	/**
	 * 파일을 SeaweedFS에서 삭제합니다.
	 * @param key 삭제할 파일의 키 (예: 'profiles/abc-123.jpg')
	 */
	async deleteFile(key: string): Promise<void> {
		const command = new DeleteObjectCommand({
			Bucket: this.storageConfig.bucket,
			Key: key,
		});

		await this.s3.send(command);
	}

	/**
	 * 여러 파일을 한 번에 삭제합니다.
	 * @param keys 삭제할 파일 키 배열
	 */
	async deleteFiles(keys: string[]): Promise<void> {
		// 병렬 삭제로 성능 최적화
		await Promise.all(keys.map((key) => this.deleteFile(key)));
	}
}

import {
	DeleteObjectCommand,
	HeadObjectCommand,
	PutObjectCommand,
	S3Client,
} from "@aws-sdk/client-s3";
import {
	STORAGE_CONFIG_KEY,
	type StorageConfigType,
} from "@config/file-storage.config";
import { Inject, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { S3_CLIENT } from "@/storage/s3.constants";

export type StorageRoundTripResult = {
	bucket: string;
	key: string;
	etag?: string;
	contentLength?: number;
	endpoint: string;
	success: boolean;
	error?: string;
};

/**
 * SeaweedFS(S3) 연결 점검을 위한 간단한 라운드트립 서비스
 * - PutObject → HeadObject → DeleteObject 순서로 동작합니다.
 */
@Injectable()
export class StorageTestService {
	constructor(
		@Inject(S3_CLIENT) private readonly s3: S3Client,
		private readonly configService: ConfigService,
	) {}

	async testRoundTrip(): Promise<StorageRoundTripResult> {
		const cfg = this.configService.get<StorageConfigType>(STORAGE_CONFIG_KEY)!;
		const key = `health/test-${Date.now()}-${Math.random().toString(36).slice(2)}.txt`;
		const body = Buffer.from("seaweedfs s3 connectivity ok", "utf8");

		try {
			// 업로드
			const putRes = await this.s3.send(
				new PutObjectCommand({
					Bucket: cfg.bucket,
					Key: key,
					Body: body,
					ContentType: "text/plain; charset=utf-8",
				}),
			);

			// 메타 조회(존재 여부 확인)
			const headRes = await this.s3.send(
				new HeadObjectCommand({ Bucket: cfg.bucket, Key: key }),
			);

			// 정리(삭제)
			await this.s3.send(
				new DeleteObjectCommand({ Bucket: cfg.bucket, Key: key }),
			);

			return {
				bucket: cfg.bucket,
				key,
				etag: putRes.ETag,
				contentLength: headRes.ContentLength,
				endpoint: cfg.endpoint,
				success: true,
			};
		} catch (err) {
			return {
				bucket: cfg.bucket,
				key,
				endpoint: cfg.endpoint,
				success: false,
				error: err instanceof Error ? err.message : String(err),
			};
		}
	}
}

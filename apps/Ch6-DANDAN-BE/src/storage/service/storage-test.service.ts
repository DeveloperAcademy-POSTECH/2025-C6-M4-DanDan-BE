import {
	DeleteObjectCommand,
	HeadObjectCommand,
	PutObjectCommand,
	S3Client,
} from "@aws-sdk/client-s3";
import storageCfg from "@config/file-storage.config";
import { Inject, Injectable } from "@nestjs/common";
import { ConfigType } from "@nestjs/config";
import { S3_CLIENT } from "@/storage/constant/s3.constants";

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
		@Inject(storageCfg.KEY)
		private readonly storageConfig: ConfigType<typeof storageCfg>,
	) {}

	async testRoundTrip(): Promise<StorageRoundTripResult> {
		const key = `health/test-${Date.now()}-${Math.random().toString(36).slice(2)}.txt`;
		const body = Buffer.from("seaweedfs s3 connectivity ok", "utf8");
		console.debug("testRoundTrip - body: ", body, " + key :", key, " \n\n");

		try {
			// 업로드
			const putRes = await this.s3.send(
				new PutObjectCommand({
					Bucket: this.storageConfig.bucket,
					Key: key,
					Body: body,
					ContentType: "text/plain; charset=utf-8",
				}),
			);
			console.debug("testRoundTrip - putRes: ", putRes, " \n\n");
			// 메타 조회(존재 여부 확인)
			const headRes = await this.s3.send(
				new HeadObjectCommand({ Bucket: this.storageConfig.bucket, Key: key }),
			);

			console.debug("testRoundTrip - headRes: ", headRes, " \n\n");

			// 정리(삭제)
			await this.s3.send(
				new DeleteObjectCommand({
					Bucket: this.storageConfig.bucket,
					Key: key,
				}),
			);

			return {
				bucket: this.storageConfig.bucket,
				key,
				etag: putRes.ETag,
				contentLength: headRes.ContentLength,
				endpoint: this.storageConfig.endpoint,
				success: true,
			};
		} catch (err) {
			console.error("S3 round-trip error:", {
				name: (err as any)?.name,
				message: (err as any)?.message,
				code: (err as any)?.code,
				$metadata: (err as any)?.$metadata,
			});

			console.error("\n\n\nS3 round-trip error:", JSON.stringify(err), " \n\n");

			return {
				bucket: this.storageConfig.bucket,
				key,
				endpoint: this.storageConfig.endpoint,
				success: false,
				error: err instanceof Error ? err.message : String(err),
			};
		}
	}
}

import {
	CreateBucketCommand,
	HeadBucketCommand,
	S3Client,
} from "@aws-sdk/client-s3";
import storageCfg from "@config/file-storage.config";
import { Inject, Injectable, OnApplicationBootstrap } from "@nestjs/common";
import { ConfigType } from "@nestjs/config";
import { S3_CLIENT } from "@/storage/constant/s3.constants";

/**
 * 애플리케이션 기동 시 S3 버킷이 없으면 생성해주는 부트스트랩 프로바이더
 */
@Injectable()
export class StorageBootstrap implements OnApplicationBootstrap {
	constructor(
		@Inject(S3_CLIENT) private readonly s3: S3Client,
		@Inject(storageCfg.KEY)
		private readonly storageConfig: ConfigType<typeof storageCfg>,
	) {}

	async onApplicationBootstrap(): Promise<void> {
		const { bucket } = this.storageConfig;

		try {
			await this.s3.send(new HeadBucketCommand({ Bucket: bucket }));
		} catch (_: unknown) {
			// 존재하지 않으면 생성
			await this.s3.send(new CreateBucketCommand({ Bucket: bucket }));
		}
	}
}

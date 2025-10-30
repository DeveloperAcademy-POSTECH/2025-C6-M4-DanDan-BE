import { S3Client } from "@aws-sdk/client-s3";
import storageConfig, {
	STORAGE_CONFIG_KEY,
	type StorageConfigType,
} from "@config/file-storage.config";
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { StorageUploadController } from "@/storage/controller/storage-upload.controller";
import { StorageTestService } from "@/storage/service/storage-test.service";
import { StorageUploadService } from "@/storage/service/storage-upload.service";
import { StorageBootstrap } from "@/storage/storage.bootstrap";
import { S3_CLIENT } from "./constant/s3.constants";

/**
 * StorageModule
 * - S3 클라이언트 프로바이더를 분리하여 관리합니다.
 * - AppModule 등에서 해당 모듈만 import 하면 S3_CLIENT 토큰으로 주입 가능합니다.
 */
@Module({
	imports: [ConfigModule.forFeature(storageConfig)],
	controllers: [StorageUploadController],
	providers: [
		{
			provide: S3_CLIENT,
			useFactory: (configService: ConfigService) => {
				const storage =
					configService.get<StorageConfigType>(STORAGE_CONFIG_KEY)!;
				return new S3Client({
					region: storage.region,
					endpoint: storage.endpoint,
					forcePathStyle: storage.forcePathStyle,
					credentials: {
						accessKeyId: storage.accessKeyId,
						secretAccessKey: storage.secretAccessKey,
					},
					// 참고: 프로토콜(http/https)은 endpoint 값으로 자동 결정됩니다.
				});
			},
			inject: [ConfigService],
		},
		StorageBootstrap,
		StorageTestService,
		StorageUploadService,
	],
	exports: [S3_CLIENT, StorageTestService, StorageUploadService],
})
export class StorageModule {}

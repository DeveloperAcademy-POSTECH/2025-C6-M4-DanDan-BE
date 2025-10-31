import { registerAs } from "@nestjs/config";
import Joi from "joi";

export const storageValidationSchema = Joi.object({
	STORAGE_ENDPOINT: Joi.string().uri().required(),
	STORAGE_PUBLIC_URL: Joi.string().uri().required(),
	STORAGE_REGION: Joi.string().default("ap-northeast-2"),
	STORAGE_ACCESS_KEY: Joi.string().required(),
	STORAGE_SECRET_KEY: Joi.string().required(),
	STORAGE_BUCKET: Joi.string().required(),
	STORAGE_USE_SSL: Joi.boolean().default(false),
	STORAGE_S3_FORCE_PATH_STYLE: Joi.boolean().default(true),
});

export const STORAGE_CONFIG_KEY = Symbol("storage");
export type StorageConfigType = {
	/** S3 클라이언트가 사용하는 내부 엔드포인트 (예: http://dandan-seaweedfs:9000) */
	endpoint: string;
	/** 외부 클라이언트가 접근하는 공개 URL (예: https://www.singyupark.cloud:8443) */
	publicUrl: string;
	region: string;
	accessKeyId: string;
	secretAccessKey: string;
	bucket: string;
	useSSL: boolean;
	forcePathStyle: boolean;
};

export default registerAs(STORAGE_CONFIG_KEY, (): StorageConfigType => {
	return {
		endpoint: process.env.STORAGE_ENDPOINT!,
		publicUrl: process.env.STORAGE_PUBLIC_URL!,
		region: process.env.STORAGE_REGION ?? "ap-northeast-2",
		accessKeyId: process.env.STORAGE_ACCESS_KEY!,
		secretAccessKey: process.env.STORAGE_SECRET_KEY!,
		bucket: process.env.STORAGE_BUCKET!,
		useSSL: process.env.STORAGE_USE_SSL === "true",
		forcePathStyle: process.env.STORAGE_S3_FORCE_PATH_STYLE === "true",
	};
});

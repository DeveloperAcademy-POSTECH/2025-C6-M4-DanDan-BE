import {
	CreateBucketCommand,
	HeadBucketCommand,
	S3Client,
	type S3ServiceException,
} from "@aws-sdk/client-s3";
import storageCfg from "@config/file-storage.config";
import {
	Inject,
	Injectable,
	LoggerService,
	OnApplicationBootstrap,
} from "@nestjs/common";
import { ConfigType } from "@nestjs/config";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { S3_CLIENT } from "@/storage/constant/s3.constants";

/**
 * 애플리케이션 기동 시 S3 버킷이 없으면 생성해주는 부트스트랩 프로바이더
 *
 * AWS SDK v3 및 SeaweedFS S3 호환 API 베스트 프랙티스를 따릅니다:
 * - S3ServiceException 타입을 통한 명확한 에러 처리
 * - 각 단계별 로깅으로 디버깅 용이성 향상
 * - 동시 실행 환경(예: 다중 인스턴스)에서의 안전한 버킷 생성
 */
@Injectable()
export class StorageBootstrap implements OnApplicationBootstrap {
	constructor(
		@Inject(S3_CLIENT) private readonly s3: S3Client,
		@Inject(storageCfg.KEY)
		private readonly storageConfig: ConfigType<typeof storageCfg>,
		@Inject(WINSTON_MODULE_NEST_PROVIDER)
		private readonly logger: LoggerService,
	) {}

	async onApplicationBootstrap(): Promise<void> {
		const { bucket } = this.storageConfig;

		this.logger.log(`S3 버킷 초기화 시작: ${bucket}`);

		try {
			await this.ensureBucketExists(bucket);
			this.logger.log(`S3 버킷 준비 완료: ${bucket}`);
		} catch (error) {
			this.logger.error(`S3 버킷 초기화 실패: ${bucket}`, error);
			throw error;
		}
	}

	/**
	 * S3 버킷이 존재하는지 확인하고, 없으면 생성합니다.
	 *
	 * @param bucket - 확인/생성할 버킷 이름
	 */
	private async ensureBucketExists(bucket: string): Promise<void> {
		try {
			// 1단계: 버킷 존재 여부 확인
			await this.s3.send(new HeadBucketCommand({ Bucket: bucket }));
			this.logger.log(`버킷이 이미 존재합니다: ${bucket}`);
			return;
		} catch (error: unknown) {
			// HeadBucket 실패 시 에러 유형에 따라 처리
			return await this.handleHeadBucketError(error, bucket);
		}
	}

	/**
	 * HeadBucket 명령 실패 시 에러를 분석하고 적절히 처리합니다.
	 *
	 * @param error - HeadBucket 실행 중 발생한 에러
	 * @param bucket - 대상 버킷 이름
	 */
	private async handleHeadBucketError(
		error: unknown,
		bucket: string,
	): Promise<void> {
		// S3 서비스 에러인지 확인
		if (!this.isS3ServiceException(error)) {
			this.logger.error("예상치 못한 에러 유형", error);
			throw error;
		}

		const { name, $metadata } = error;
		const statusCode = $metadata.httpStatusCode;

		this.logger.debug(
			`HeadBucket 에러 - name: ${name}, status: ${statusCode}, requestId: ${$metadata.requestId}`,
		);

		// 404 에러: 버킷이 존재하지 않음 -> 생성 시도
		if (statusCode === 404 || name === "NotFound" || name === "NoSuchBucket") {
			this.logger.log(`버킷이 존재하지 않습니다. 생성을 시도합니다: ${bucket}`);
			return await this.createBucket(bucket);
		}

		// 403 에러: 권한 문제 -> 설정 확인 필요
		if (statusCode === 403) {
			this.logger.error(
				`버킷 접근 권한이 없습니다. 자격 증명을 확인하세요: ${bucket}`,
			);
			throw error;
		}

		// 기타 에러: 로깅 후 재throw
		this.logger.error(`HeadBucket 실패: ${name}`, error);
		throw error;
	}

	/**
	 * S3 버킷을 생성합니다.
	 *
	 * 동시 실행 환경에서 다른 인스턴스가 같은 버킷을 생성할 수 있으므로
	 * BucketAlreadyExists 및 BucketAlreadyOwnedByYou 에러를 정상으로 처리합니다.
	 *
	 * @param bucket - 생성할 버킷 이름
	 */
	private async createBucket(bucket: string): Promise<void> {
		try {
			await this.s3.send(new CreateBucketCommand({ Bucket: bucket }));
			this.logger.log(`버킷 생성 성공: ${bucket}`);
		} catch (error: unknown) {
			// S3 서비스 에러인지 확인
			if (!this.isS3ServiceException(error)) {
				this.logger.error("버킷 생성 중 예상치 못한 에러", error);
				throw error;
			}

			const { name, $metadata } = error;

			// 버킷이 이미 존재하는 경우 - 정상 처리
			if (
				name === "BucketAlreadyExists" ||
				name === "BucketAlreadyOwnedByYou"
			) {
				this.logger.log(
					`버킷이 이미 존재합니다 (${name}): ${bucket} - 계속 진행합니다.`,
				);
				return;
			}

			// 기타 에러: 로깅 후 재throw
			this.logger.error(
				`버킷 생성 실패: ${name}, requestId: ${$metadata.requestId}`,
				error,
			);
			throw error;
		}
	}

	/**
	 * 에러가 S3ServiceException 타입인지 타입 가드
	 *
	 * AWS SDK v3의 모든 S3 에러는 $metadata 속성을 가지고 있습니다.
	 *
	 * @param error - 검사할 에러 객체
	 * @returns S3ServiceException 여부
	 */
	private isS3ServiceException(error: unknown): error is S3ServiceException {
		return (
			typeof error === "object" &&
			error !== null &&
			"$metadata" in error &&
			"name" in error
		);
	}
}

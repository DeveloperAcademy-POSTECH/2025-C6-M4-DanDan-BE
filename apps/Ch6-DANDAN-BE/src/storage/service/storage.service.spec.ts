import storageCfg from "@config/file-storage.config";
import { Test, TestingModule } from "@nestjs/testing";
import { S3_CLIENT } from "@/storage/constant/s3.constants";
import { StorageService } from "./storage.service";

// Mock 파일 생성 헬퍼
function createMockFile(
	originalname: string,
	mimetype: string,
	content = "test content",
): Express.Multer.File {
	return {
		originalname,
		mimetype,
		buffer: Buffer.from(content),
		size: Buffer.from(content).length,
		fieldname: "file",
		encoding: "7bit",
		destination: "",
		filename: "",
		path: "",
		stream: null as any,
	};
}

describe("StorageService", () => {
	let service: StorageService;
	let s3Client: { send: jest.Mock };

	beforeEach(async () => {
		// Mock S3Client
		const mockS3Client = {
			send: jest.fn() as jest.Mock,
		};

		// Mock StorageConfig
		const mockStorageConfig = {
			bucket: "test-bucket",
			publicUrl: "https://storage.test.com",
			endpoint: "http://localhost:9000",
			region: "us-east-1",
			accessKeyId: "test-access-key",
			secretAccessKey: "test-secret-key",
		};

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				StorageService,
				{
					provide: S3_CLIENT,
					useValue: mockS3Client,
				},
				{
					provide: storageCfg.KEY,
					useValue: mockStorageConfig,
				},
			],
		}).compile();

		service = module.get<StorageService>(StorageService);
		s3Client = module.get(S3_CLIENT);
	});

	afterEach(() => {
		jest.clearAllMocks();
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// uploadFile() - 성공 시나리오
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("uploadFile() - 성공 시나리오", () => {
		it("폴더 경로가 있는 경우 정상 업로드해야 한다", async () => {
			// Arrange
			const mockFile = createMockFile("test.jpg", "image/jpeg");
			const mockETag = '"abc123"';
			s3Client.send.mockResolvedValueOnce({ ETag: mockETag });

			// Act
			const result = await service.uploadFile(mockFile, "profiles/");

			// Assert
			expect(result.key).toMatch(/^profiles\/[a-f0-9-]{36}\.jpg$/);
			expect(result.url).toMatch(
				/^https:\/\/storage\.test\.com\/test-bucket\/profiles\/[a-f0-9-]{36}\.jpg$/,
			);
			expect(result.bucket).toBe("test-bucket");
			expect(result.etag).toBe(mockETag);
			expect(s3Client.send).toHaveBeenCalledTimes(1);
		});

		it("폴더 경로가 없는 경우 루트에 업로드해야 한다", async () => {
			// Arrange
			const mockFile = createMockFile("test.png", "image/png");
			s3Client.send.mockResolvedValueOnce({ ETag: '"etag"' });

			// Act
			const result = await service.uploadFile(mockFile, "");

			// Assert
			expect(result.key).toMatch(/^[a-f0-9-]{36}\.png$/);
			expect(result.url).toMatch(
				/^https:\/\/storage\.test\.com\/test-bucket\/[a-f0-9-]{36}\.png$/,
			);
		});

		it("파일 확장자가 올바르게 추출되어야 한다 (.png)", async () => {
			// Arrange
			const mockFile = createMockFile("image.png", "image/png");
			s3Client.send.mockResolvedValueOnce({ ETag: '"etag"' });

			// Act
			const result = await service.uploadFile(mockFile);

			// Assert
			expect(result.key).toMatch(/\.png$/);
		});

		it("파일 확장자가 올바르게 추출되어야 한다 (.jpeg)", async () => {
			// Arrange
			const mockFile = createMockFile("photo.jpeg", "image/jpeg");
			s3Client.send.mockResolvedValueOnce({ ETag: '"etag"' });

			// Act
			const result = await service.uploadFile(mockFile);

			// Assert
			expect(result.key).toMatch(/\.jpeg$/);
		});

		it("한글 파일명이 Base64로 안전하게 인코딩되어야 한다", async () => {
			// Arrange
			const mockFile = createMockFile("테스트이미지.jpg", "image/jpeg");
			s3Client.send.mockResolvedValueOnce({ ETag: '"etag"' });

			// Act
			await service.uploadFile(mockFile);

			// Assert
			const putCommand = s3Client.send.mock.calls[0][0] as any;
			expect(putCommand.constructor.name).toBe("PutObjectCommand");
			const originalNameBase64 = putCommand.input.Metadata.originalName;
			expect(typeof originalNameBase64).toBe("string");

			// Base64 디코딩하여 원본 파일명 복원 확인
			const decodedName = Buffer.from(originalNameBase64, "base64").toString(
				"utf8",
			);
			expect(decodedName).toBe("테스트이미지.jpg");
		});

		it("ContentType이 올바르게 전달되어야 한다", async () => {
			// Arrange
			const mockFile = createMockFile("test.jpg", "image/jpeg");
			s3Client.send.mockResolvedValueOnce({ ETag: '"etag"' });

			// Act
			await service.uploadFile(mockFile);

			// Assert
			const putCommand = s3Client.send.mock.calls[0][0] as any;
			expect(putCommand.input.ContentType).toBe("image/jpeg");
		});

		it("메타데이터에 업로드 시간이 ISO 형식으로 저장되어야 한다", async () => {
			// Arrange
			const mockFile = createMockFile("test.jpg", "image/jpeg");
			s3Client.send.mockResolvedValueOnce({ ETag: '"etag"' });
			const beforeUpload = new Date();

			// Act
			await service.uploadFile(mockFile);
			const afterUpload = new Date();

			// Assert
			const putCommand = s3Client.send.mock.calls[0][0] as any;
			const uploadedAt = putCommand.input.Metadata.uploadedAt;

			// ISO 8601 형식 검증
			expect(uploadedAt).toMatch(
				/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
			);

			// 시간 범위 검증 (5초 이내)
			const uploadedDate = new Date(uploadedAt);
			expect(uploadedDate.getTime()).toBeGreaterThanOrEqual(
				beforeUpload.getTime(),
			);
			expect(uploadedDate.getTime()).toBeLessThanOrEqual(afterUpload.getTime());
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// uploadFile() - 에러 처리
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("uploadFile() - 에러 처리", () => {
		it("S3 연결 실패 시 에러를 전파해야 한다", async () => {
			// Arrange
			const mockFile = createMockFile("test.jpg", "image/jpeg");
			const networkError = new Error("Network error: ECONNREFUSED");
			s3Client.send.mockRejectedValueOnce(networkError);

			// Act & Assert
			await expect(service.uploadFile(mockFile)).rejects.toThrow(
				"Network error: ECONNREFUSED",
			);
		});

		it("잘못된 버킷 이름 시 에러를 전파해야 한다", async () => {
			// Arrange
			const mockFile = createMockFile("test.jpg", "image/jpeg");
			const bucketError = new Error("NoSuchBucket");
			bucketError.name = "NoSuchBucket";
			s3Client.send.mockRejectedValueOnce(bucketError);

			// Act & Assert
			await expect(service.uploadFile(mockFile)).rejects.toThrow(
				"NoSuchBucket",
			);
		});

		it("파일 확장자가 없는 경우에도 처리 가능해야 한다", async () => {
			// Arrange
			const mockFile = createMockFile("README", "text/plain");
			s3Client.send.mockResolvedValueOnce({ ETag: '"etag"' });

			// Act
			const result = await service.uploadFile(mockFile);

			// Assert
			// 확장자가 없으므로 UUID만 키로 사용
			expect(result.key).toMatch(/^[a-f0-9-]{36}$/);
			expect(result.key).not.toContain(".");
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// uploadFiles() - 성공 시나리오
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("uploadFiles() - 성공 시나리오", () => {
		it("여러 파일이 병렬로 업로드되어야 한다", async () => {
			// Arrange
			const mockFiles = [
				createMockFile("photo1.jpg", "image/jpeg"),
				createMockFile("photo2.jpg", "image/jpeg"),
				createMockFile("photo3.jpg", "image/jpeg"),
			];
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"etag1"' })
				.mockResolvedValueOnce({ ETag: '"etag2"' })
				.mockResolvedValueOnce({ ETag: '"etag3"' });

			// Act
			const results = await service.uploadFiles(mockFiles, "walks/");

			// Assert
			expect(results).toHaveLength(3);
			expect(results[0].key).toMatch(/^walks\/[a-f0-9-]{36}\.jpg$/);
			expect(results[1].key).toMatch(/^walks\/[a-f0-9-]{36}\.jpg$/);
			expect(results[2].key).toMatch(/^walks\/[a-f0-9-]{36}\.jpg$/);
			expect(results[0].etag).toBe('"etag1"');
			expect(results[1].etag).toBe('"etag2"');
			expect(results[2].etag).toBe('"etag3"');
			expect(s3Client.send).toHaveBeenCalledTimes(3);

			// 각 키가 서로 다른지 확인 (UUID 고유성)
			const keys = results.map((r) => r.key);
			expect(new Set(keys).size).toBe(3);
		});

		it("빈 배열 입력 시 빈 배열을 반환해야 한다", async () => {
			// Arrange
			const emptyFiles: Express.Multer.File[] = [];

			// Act
			const results = await service.uploadFiles(emptyFiles);

			// Assert
			expect(results).toEqual([]);
			expect(s3Client.send).not.toHaveBeenCalled();
		});

		it("단일 파일도 배열로 처리 가능해야 한다", async () => {
			// Arrange
			const mockFiles = [createMockFile("single.jpg", "image/jpeg")];
			s3Client.send.mockResolvedValueOnce({ ETag: '"etag"' });

			// Act
			const results = await service.uploadFiles(mockFiles);

			// Assert
			expect(results).toHaveLength(1);
			expect(results[0].key).toMatch(/^[a-f0-9-]{36}\.jpg$/);
			expect(s3Client.send).toHaveBeenCalledTimes(1);
		});

		it("폴더 경로가 모든 파일에 공통 적용되어야 한다", async () => {
			// Arrange
			const mockFiles = [
				createMockFile("a.jpg", "image/jpeg"),
				createMockFile("b.png", "image/png"),
				createMockFile("c.pdf", "application/pdf"),
			];
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"etag1"' })
				.mockResolvedValueOnce({ ETag: '"etag2"' })
				.mockResolvedValueOnce({ ETag: '"etag3"' });

			// Act
			const results = await service.uploadFiles(mockFiles, "photos/");

			// Assert
			expect(results[0].key).toMatch(/^photos\/[a-f0-9-]{36}\.jpg$/);
			expect(results[1].key).toMatch(/^photos\/[a-f0-9-]{36}\.png$/);
			expect(results[2].key).toMatch(/^photos\/[a-f0-9-]{36}\.pdf$/);
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// uploadFiles() - 에러 처리
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("uploadFiles() - 에러 처리", () => {
		it("일부 파일 업로드 실패 시 전체 실패해야 한다", async () => {
			// Arrange
			const mockFiles = [
				createMockFile("a.jpg", "image/jpeg"),
				createMockFile("b.jpg", "image/jpeg"),
				createMockFile("c.jpg", "image/jpeg"),
			];
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"etag1"' })
				.mockRejectedValueOnce(new Error("Upload failed")) // 2번째 파일 실패
				.mockResolvedValueOnce({ ETag: '"etag3"' });

			// Act & Assert
			await expect(service.uploadFiles(mockFiles)).rejects.toThrow(
				"Upload failed",
			);
		});

		it("모든 파일 업로드 실패 시 에러를 전파해야 한다", async () => {
			// Arrange
			const mockFiles = [
				createMockFile("a.jpg", "image/jpeg"),
				createMockFile("b.jpg", "image/jpeg"),
			];
			const error = new Error("S3 connection error");
			s3Client.send.mockRejectedValue(error);

			// Act & Assert
			await expect(service.uploadFiles(mockFiles)).rejects.toThrow(
				"S3 connection error",
			);
		});

		it("uploadFile 에러가 그대로 전파되어야 한다", async () => {
			// Arrange
			const mockFiles = [createMockFile("test.jpg", "image/jpeg")];
			const customError = new Error("Custom upload error");
			customError.name = "CustomError";
			s3Client.send.mockRejectedValueOnce(customError);

			// Act & Assert
			await expect(service.uploadFiles(mockFiles)).rejects.toThrow(
				"Custom upload error",
			);
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// deleteFile() - 성공 시나리오
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("deleteFile() - 성공 시나리오", () => {
		it("정상적으로 파일을 삭제해야 한다", async () => {
			// Arrange
			const key = "profiles/test.jpg";
			s3Client.send.mockResolvedValueOnce({});

			// Act
			const result = await service.deleteFile(key);

			// Assert
			expect(result).toBeUndefined();
			expect(s3Client.send).toHaveBeenCalledTimes(1);

			const deleteCommand = s3Client.send.mock.calls[0][0] as any;
			expect(deleteCommand.constructor.name).toBe("DeleteObjectCommand");
		});

		it("DeleteObjectCommand 파라미터가 정확해야 한다", async () => {
			// Arrange
			const key = "walks/abc-123.jpg";
			s3Client.send.mockResolvedValueOnce({});

			// Act
			await service.deleteFile(key);

			// Assert
			const deleteCommand = s3Client.send.mock.calls[0][0] as any;
			expect(deleteCommand.input.Bucket).toBe("test-bucket");
			expect(deleteCommand.input.Key).toBe("walks/abc-123.jpg");
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// deleteFile() - 에러 처리
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("deleteFile() - 에러 처리", () => {
		it("존재하지 않는 파일 삭제 시 에러를 전파해야 한다", async () => {
			// Arrange
			const key = "invalid.jpg";
			const noSuchKeyError = new Error("NoSuchKey");
			noSuchKeyError.name = "NoSuchKey";
			s3Client.send.mockRejectedValueOnce(noSuchKeyError);

			// Act & Assert
			await expect(service.deleteFile(key)).rejects.toThrow("NoSuchKey");
		});

		it("S3 연결 실패 시 에러를 전파해야 한다", async () => {
			// Arrange
			const key = "test.jpg";
			const networkError = new Error("Connection timeout");
			s3Client.send.mockRejectedValueOnce(networkError);

			// Act & Assert
			await expect(service.deleteFile(key)).rejects.toThrow(
				"Connection timeout",
			);
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// deleteFiles() - 성공 시나리오
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("deleteFiles() - 성공 시나리오", () => {
		it("여러 파일이 병렬로 삭제되어야 한다", async () => {
			// Arrange
			const keys = ["a.jpg", "b.jpg", "c.jpg"];
			s3Client.send.mockResolvedValue({});

			// Act
			await service.deleteFiles(keys);

			// Assert
			expect(s3Client.send).toHaveBeenCalledTimes(3);
		});

		it("빈 배열 입력 시 아무 작업도 수행하지 않아야 한다", async () => {
			// Arrange
			const emptyKeys: string[] = [];

			// Act
			await service.deleteFiles(emptyKeys);

			// Assert
			expect(s3Client.send).not.toHaveBeenCalled();
		});

		it("단일 파일도 배열로 처리 가능해야 한다", async () => {
			// Arrange
			const keys = ["test.jpg"];
			s3Client.send.mockResolvedValueOnce({});

			// Act
			await service.deleteFiles(keys);

			// Assert
			expect(s3Client.send).toHaveBeenCalledTimes(1);
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// deleteFiles() - 에러 처리
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("deleteFiles() - 에러 처리", () => {
		it("일부 파일 삭제 실패 시 전체 실패해야 한다", async () => {
			// Arrange
			const keys = ["a.jpg", "b.jpg", "c.jpg"];
			s3Client.send
				.mockResolvedValueOnce({})
				.mockRejectedValueOnce(new Error("Delete failed"))
				.mockResolvedValueOnce({});

			// Act & Assert
			await expect(service.deleteFiles(keys)).rejects.toThrow("Delete failed");
		});

		it("모든 파일 삭제 실패 시 에러를 전파해야 한다", async () => {
			// Arrange
			const keys = ["a.jpg", "b.jpg"];
			const error = new Error("S3 error");
			s3Client.send.mockRejectedValue(error);

			// Act & Assert
			await expect(service.deleteFiles(keys)).rejects.toThrow("S3 error");
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// 통합 시나리오
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("통합 시나리오", () => {
		it("업로드 후 삭제하는 라운드트립이 정상 작동해야 한다", async () => {
			// Arrange
			const mockFile = createMockFile("test.jpg", "image/jpeg");
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"etag"' }) // uploadFile
				.mockResolvedValueOnce({}); // deleteFile

			// Act
			const uploadResult = await service.uploadFile(mockFile, "temp/");
			await service.deleteFile(uploadResult.key);

			// Assert
			expect(s3Client.send).toHaveBeenCalledTimes(2);

			// PutObjectCommand 검증
			const putCommand = s3Client.send.mock.calls[0][0] as any;
			expect(putCommand.constructor.name).toBe("PutObjectCommand");
			expect(putCommand.input.Key).toBe(uploadResult.key);

			// DeleteObjectCommand 검증
			const deleteCommand = s3Client.send.mock.calls[1][0] as any;
			expect(deleteCommand.constructor.name).toBe("DeleteObjectCommand");
			expect(deleteCommand.input.Key).toBe(uploadResult.key);
		});

		it("다중 업로드 후 다중 삭제가 정상 작동해야 한다", async () => {
			// Arrange
			const mockFiles = [
				createMockFile("a.jpg", "image/jpeg"),
				createMockFile("b.jpg", "image/jpeg"),
				createMockFile("c.jpg", "image/jpeg"),
			];
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"etag1"' })
				.mockResolvedValueOnce({ ETag: '"etag2"' })
				.mockResolvedValueOnce({ ETag: '"etag3"' })
				.mockResolvedValueOnce({}) // delete 1
				.mockResolvedValueOnce({}) // delete 2
				.mockResolvedValueOnce({}); // delete 3

			// Act
			const uploadResults = await service.uploadFiles(mockFiles, "batch/");
			const keys = uploadResults.map((r) => r.key);
			await service.deleteFiles(keys);

			// Assert
			expect(s3Client.send).toHaveBeenCalledTimes(6); // 3 uploads + 3 deletes
			expect(uploadResults).toHaveLength(3);

			// 모든 키가 batch/ 폴더에 있는지 확인
			keys.forEach((key) => {
				expect(key).toMatch(/^batch\/[a-f0-9-]{36}\.jpg$/);
			});
		});
	});
});

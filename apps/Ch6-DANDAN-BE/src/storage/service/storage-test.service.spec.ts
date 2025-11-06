import storageCfg from "@config/file-storage.config";
import { Test, TestingModule } from "@nestjs/testing";
import { S3_CLIENT } from "@/storage/constant/s3.constants";
import { StorageTestService } from "./storage-test.service";

describe("StorageTestService", () => {
	let service: StorageTestService;
	let s3Client: { send: jest.Mock };
	let consoleDebugSpy: jest.SpyInstance;
	let consoleErrorSpy: jest.SpyInstance;

	beforeEach(async () => {
		// Mock S3Client
		const mockS3Client = {
			send: jest.fn() as jest.Mock,
		};

		// Mock StorageConfig
		const mockStorageConfig = {
			bucket: "test-bucket",
			endpoint: "http://localhost:9000",
		};

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				StorageTestService,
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

		service = module.get<StorageTestService>(StorageTestService);
		s3Client = module.get(S3_CLIENT);

		// Spy on console methods
		consoleDebugSpy = jest.spyOn(console, "debug").mockImplementation();
		consoleErrorSpy = jest.spyOn(console, "error").mockImplementation();
	});

	afterEach(() => {
		jest.clearAllMocks();
		consoleDebugSpy.mockRestore();
		consoleErrorSpy.mockRestore();
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// 성공 시나리오
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("testRoundTrip() - 성공 시나리오", () => {
		it("정상 라운드트립 시 success=true와 함께 결과를 반환해야 한다", async () => {
			// Arrange
			const mockPutResponse = { ETag: '"abc123"' };
			const mockHeadResponse = { ContentLength: 29 };
			s3Client.send
				.mockResolvedValueOnce(mockPutResponse as any) // PutObject
				.mockResolvedValueOnce(mockHeadResponse as any) // HeadObject
				.mockResolvedValueOnce({} as any); // DeleteObject

			// Act
			const result = await service.testRoundTrip();

			// Assert
			expect(result.success).toBe(true);
			expect(result.bucket).toBe("test-bucket");
			expect(result.key).toMatch(/^health\/test-\d+-[a-z0-9]+\.txt$/);
			expect(result.etag).toBe('"abc123"');
			expect(result.contentLength).toBe(29);
			expect(result.endpoint).toBe("http://localhost:9000");
			expect(result.error).toBeUndefined();
		});

		it("PutObjectCommand를 올바른 파라미터로 호출해야 한다", async () => {
			// Arrange
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"test"' } as any)
				.mockResolvedValueOnce({ ContentLength: 29 } as any)
				.mockResolvedValueOnce({} as any);

			// Act
			await service.testRoundTrip();

			// Assert
			expect(s3Client.send).toHaveBeenCalledTimes(3);
			const putCommand = s3Client.send.mock.calls[0][0] as any;
			expect(putCommand.constructor.name).toBe("PutObjectCommand");
			expect(putCommand.input).toMatchObject({
				Bucket: "test-bucket",
				ContentType: "text/plain; charset=utf-8",
			});
			expect(putCommand.input.Key).toMatch(/^health\/test-\d+-[a-z0-9]+\.txt$/);
			expect(Buffer.isBuffer(putCommand.input.Body)).toBe(true);
			expect(putCommand.input.Body.toString()).toBe(
				"seaweedfs s3 connectivity ok",
			);
		});

		it("생성되는 키가 'health/test-' 접두사와 타임스탬프를 포함해야 한다", async () => {
			// Arrange
			const beforeTimestamp = Date.now();
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"test"' } as any)
				.mockResolvedValueOnce({ ContentLength: 29 } as any)
				.mockResolvedValueOnce({} as any);

			// Act
			const result = await service.testRoundTrip();
			const afterTimestamp = Date.now();

			// Assert
			expect(result.key).toMatch(/^health\/test-\d+-[a-z0-9]+\.txt$/);
			const timestampMatch = result.key.match(/test-(\d+)-/);
			expect(timestampMatch).not.toBeNull();
			const extractedTimestamp = Number.parseInt(timestampMatch![1], 10);
			expect(extractedTimestamp).toBeGreaterThanOrEqual(beforeTimestamp);
			expect(extractedTimestamp).toBeLessThanOrEqual(afterTimestamp);
		});

		it("HeadObjectCommand를 정확한 bucket과 key로 호출해야 한다", async () => {
			// Arrange
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"test"' } as any)
				.mockResolvedValueOnce({ ContentLength: 29 } as any)
				.mockResolvedValueOnce({} as any);

			// Act
			await service.testRoundTrip();

			// Assert
			const putCommand = s3Client.send.mock.calls[0][0] as any;
			const headCommand = s3Client.send.mock.calls[1][0] as any;
			expect(headCommand.constructor.name).toBe("HeadObjectCommand");
			expect(headCommand.input).toEqual({
				Bucket: "test-bucket",
				Key: putCommand.input.Key,
			});
		});

		it("DeleteObjectCommand를 정확한 bucket과 key로 호출해야 한다", async () => {
			// Arrange
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"test"' } as any)
				.mockResolvedValueOnce({ ContentLength: 29 } as any)
				.mockResolvedValueOnce({} as any);

			// Act
			await service.testRoundTrip();

			// Assert
			const putCommand = s3Client.send.mock.calls[0][0] as any;
			const deleteCommand = s3Client.send.mock.calls[2][0] as any;
			expect(deleteCommand.constructor.name).toBe("DeleteObjectCommand");
			expect(deleteCommand.input).toEqual({
				Bucket: "test-bucket",
				Key: putCommand.input.Key,
			});
		});

		it("PutObject의 ETag를 응답에 포함해야 한다", async () => {
			// Arrange
			const testETag = '"unique-etag-12345"';
			s3Client.send
				.mockResolvedValueOnce({ ETag: testETag } as any)
				.mockResolvedValueOnce({ ContentLength: 29 } as any)
				.mockResolvedValueOnce({} as any);

			// Act
			const result = await service.testRoundTrip();

			// Assert
			expect(result.etag).toBe(testETag);
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// 실패 시나리오
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("testRoundTrip() - 실패 시나리오", () => {
		it("PutObject 실패 시 success=false와 에러 메시지를 반환해야 한다", async () => {
			// Arrange
			const error = new Error("Connection timeout");
			s3Client.send.mockRejectedValueOnce(error);

			// Act
			const result = await service.testRoundTrip();

			// Assert
			expect(result.success).toBe(false);
			expect(result.error).toBe("Connection timeout");
			expect(result.bucket).toBe("test-bucket");
			expect(result.key).toMatch(/^health\/test-\d+-[a-z0-9]+\.txt$/);
			expect(result.endpoint).toBe("http://localhost:9000");
			expect(result.etag).toBeUndefined();
			expect(result.contentLength).toBeUndefined();
		});

		it("HeadObject 실패 시 success=false와 에러 메시지를 반환해야 한다", async () => {
			// Arrange
			const error = new Error("Object not found");
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"test"' } as any) // PutObject 성공
				.mockRejectedValueOnce(error); // HeadObject 실패

			// Act
			const result = await service.testRoundTrip();

			// Assert
			expect(result.success).toBe(false);
			expect(result.error).toBe("Object not found");
			expect(s3Client.send).toHaveBeenCalledTimes(2);
		});

		it("DeleteObject 실패 시 success=false와 에러 메시지를 반환해야 한다", async () => {
			// Arrange
			const error = new Error("Permission denied");
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"test"' } as any) // PutObject 성공
				.mockResolvedValueOnce({ ContentLength: 29 } as any) // HeadObject 성공
				.mockRejectedValueOnce(error); // DeleteObject 실패

			// Act
			const result = await service.testRoundTrip();

			// Assert
			expect(result.success).toBe(false);
			expect(result.error).toBe("Permission denied");
			expect(s3Client.send).toHaveBeenCalledTimes(3);
		});

		it("Error 객체의 message를 에러 필드에 포함해야 한다", async () => {
			// Arrange
			const errorMessage = "Network error: ECONNREFUSED";
			s3Client.send.mockRejectedValueOnce(new Error(errorMessage));

			// Act
			const result = await service.testRoundTrip();

			// Assert
			expect(result.error).toBe(errorMessage);
		});

		it("Error가 아닌 객체가 throw되면 String으로 변환해야 한다", async () => {
			// Arrange
			const errorObject = {
				code: "NetworkError",
				details: "Connection failed",
			};
			s3Client.send.mockRejectedValueOnce(errorObject);

			// Act
			const result = await service.testRoundTrip();

			// Assert
			expect(result.success).toBe(false);
			expect(typeof result.error).toBe("string");
			expect(result.error).toBe(String(errorObject));
		});

		it("S3 에러 발생 시 console.error를 두 번 호출해야 한다", async () => {
			// Arrange
			const error = new Error("S3 error");
			s3Client.send.mockRejectedValueOnce(error);

			// Act
			await service.testRoundTrip();

			// Assert
			expect(consoleErrorSpy).toHaveBeenCalledTimes(2);
			expect(consoleErrorSpy).toHaveBeenNthCalledWith(
				1,
				"S3 round-trip error:",
				expect.objectContaining({
					name: error.name,
					message: error.message,
				}),
			);
			expect(consoleErrorSpy).toHaveBeenNthCalledWith(
				2,
				"\n\n\nS3 round-trip error:",
				JSON.stringify(error),
				" \n\n",
			);
		});

		it("에러 발생 시에도 bucket, key, endpoint를 결과에 포함해야 한다", async () => {
			// Arrange
			const error = new Error("Test error");
			s3Client.send.mockRejectedValueOnce(error);

			// Act
			const result = await service.testRoundTrip();

			// Assert
			expect(result.bucket).toBe("test-bucket");
			expect(result.key).toMatch(/^health\/test-\d+-[a-z0-9]+\.txt$/);
			expect(result.endpoint).toBe("http://localhost:9000");
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// Body 및 ContentType
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("testRoundTrip() - Body 및 ContentType", () => {
		it("Body를 UTF-8 Buffer로 변환하여 전송해야 한다", async () => {
			// Arrange
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"test"' } as any)
				.mockResolvedValueOnce({ ContentLength: 29 } as any)
				.mockResolvedValueOnce({} as any);

			// Act
			await service.testRoundTrip();

			// Assert
			const putCommand = s3Client.send.mock.calls[0][0] as any;
			const expectedBody = Buffer.from("seaweedfs s3 connectivity ok", "utf8");
			expect(Buffer.isBuffer(putCommand.input.Body)).toBe(true);
			expect(putCommand.input.Body).toEqual(expectedBody);
		});

		it("ContentType을 'text/plain; charset=utf-8'로 설정해야 한다", async () => {
			// Arrange
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"test"' } as any)
				.mockResolvedValueOnce({ ContentLength: 29 } as any)
				.mockResolvedValueOnce({} as any);

			// Act
			await service.testRoundTrip();

			// Assert
			const putCommand = s3Client.send.mock.calls[0][0] as any;
			expect(putCommand.input.ContentType).toBe("text/plain; charset=utf-8");
		});

		it("HeadObject 응답의 ContentLength를 결과에 포함해야 한다", async () => {
			// Arrange
			const testContentLength = 12345;
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"test"' } as any)
				.mockResolvedValueOnce({ ContentLength: testContentLength } as any)
				.mockResolvedValueOnce({} as any);

			// Act
			const result = await service.testRoundTrip();

			// Assert
			expect(result.contentLength).toBe(testContentLength);
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// 설정값 검증
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("testRoundTrip() - 설정값 검증", () => {
		it("storageConfig.bucket을 모든 명령어에서 사용해야 한다", async () => {
			// Arrange
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"test"' } as any)
				.mockResolvedValueOnce({ ContentLength: 29 } as any)
				.mockResolvedValueOnce({} as any);

			// Act
			await service.testRoundTrip();

			// Assert
			const putCommand = s3Client.send.mock.calls[0][0] as any;
			const headCommand = s3Client.send.mock.calls[1][0] as any;
			const deleteCommand = s3Client.send.mock.calls[2][0] as any;
			expect(putCommand.input.Bucket).toBe("test-bucket");
			expect(headCommand.input.Bucket).toBe("test-bucket");
			expect(deleteCommand.input.Bucket).toBe("test-bucket");
		});

		it("storageConfig.endpoint를 응답에 포함해야 한다", async () => {
			// Arrange
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"test"' } as any)
				.mockResolvedValueOnce({ ContentLength: 29 } as any)
				.mockResolvedValueOnce({} as any);

			// Act
			const result = await service.testRoundTrip();

			// Assert
			expect(result.endpoint).toBe("http://localhost:9000");
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// 키 생성 로직
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("testRoundTrip() - 키 생성 로직", () => {
		it("각 호출마다 고유한 키를 생성해야 한다", async () => {
			// Arrange
			s3Client.send
				.mockResolvedValueOnce({ ETag: '"test1"' } as any)
				.mockResolvedValueOnce({ ContentLength: 29 } as any)
				.mockResolvedValueOnce({} as any)
				.mockResolvedValueOnce({ ETag: '"test2"' } as any)
				.mockResolvedValueOnce({ ContentLength: 29 } as any)
				.mockResolvedValueOnce({} as any);

			// Act
			const result1 = await service.testRoundTrip();
			// Small delay to ensure different timestamp
			await new Promise((resolve) => setTimeout(resolve, 10));
			const result2 = await service.testRoundTrip();

			// Assert
			expect(result1.key).not.toBe(result2.key);
			expect(result1.key).toMatch(/^health\/test-\d+-[a-z0-9]+\.txt$/);
			expect(result2.key).toMatch(/^health\/test-\d+-[a-z0-9]+\.txt$/);
		});

		it("키가 타임스탬프와 랜덤 문자열을 모두 포함해야 한다", async () => {
			// Arrange
			const originalDateNow = Date.now;
			const originalMathRandom = Math.random;
			Date.now = jest.fn(() => 1234567890);
			Math.random = jest.fn(() => 0.123456789);

			s3Client.send
				.mockResolvedValueOnce({ ETag: '"test"' } as any)
				.mockResolvedValueOnce({ ContentLength: 29 } as any)
				.mockResolvedValueOnce({} as any);

			// Act
			const result = await service.testRoundTrip();

			// Assert
			// Math.random().toString(36).slice(2) with 0.123456789
			// -> "0.123456789".toString(36) -> "0.4fzyo82mvyr"
			// -> slice(2) -> "4fzyo82mvyr"
			expect(result.key).toMatch(/^health\/test-1234567890-[a-z0-9]+\.txt$/);

			// Cleanup
			Date.now = originalDateNow;
			Math.random = originalMathRandom;
		});
	});
});

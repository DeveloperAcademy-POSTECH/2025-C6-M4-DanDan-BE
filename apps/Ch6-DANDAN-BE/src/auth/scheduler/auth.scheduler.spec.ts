import type { LoggerService } from "@nestjs/common";
import type { TestingModule } from "@nestjs/testing";
import { Test } from "@nestjs/testing";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { RefreshTokenRepository } from "../repository/refresh-token.repository";
import { AuthScheduler } from "./auth.scheduler";

describe("AuthScheduler", () => {
	let scheduler: AuthScheduler;
	let refreshTokenRepository: jest.Mocked<RefreshTokenRepository>;
	let logger: jest.Mocked<LoggerService>;

	beforeEach(async () => {
		// Mock RefreshTokenRepository
		const mockRefreshTokenRepository = {
			deleteExpired: jest.fn(),
		};

		// Mock Logger
		const mockLogger = {
			log: jest.fn(),
			error: jest.fn(),
			warn: jest.fn(),
			debug: jest.fn(),
		};

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				AuthScheduler,
				{
					provide: RefreshTokenRepository,
					useValue: mockRefreshTokenRepository,
				},
				{
					provide: WINSTON_MODULE_NEST_PROVIDER,
					useValue: mockLogger,
				},
			],
		}).compile();

		scheduler = module.get<AuthScheduler>(AuthScheduler);
		refreshTokenRepository = module.get(RefreshTokenRepository);
		logger = module.get(WINSTON_MODULE_NEST_PROVIDER);
	});

	afterEach(() => {
		jest.clearAllMocks();
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// handleExpiredTokenCleanup() - @Cron('1 0 * * *')
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("handleExpiredTokenCleanup()", () => {
		it("매일 자정 1분에 만료된 토큰을 성공적으로 삭제해야 한다", async () => {
			// Arrange
			refreshTokenRepository.deleteExpired.mockResolvedValue();

			// Act
			await scheduler.handleExpiredTokenCleanup();

			// Assert
			// 1. 시작 로그
			expect(logger.log).toHaveBeenCalledWith(
				"=== Expired Token Cleanup Started ===",
			);

			// 2. Repository 메서드 호출
			expect(refreshTokenRepository.deleteExpired).toHaveBeenCalledTimes(1);

			// 3. 성공 로그
			expect(logger.log).toHaveBeenCalledWith(
				"Expired tokens cleaned up successfully",
			);

			// 4. 에러 로그가 호출되지 않았는지 확인
			expect(logger.error).not.toHaveBeenCalled();
		});

		it("refreshTokenRepository.deleteExpired() 호출을 검증해야 한다", async () => {
			// Arrange
			refreshTokenRepository.deleteExpired.mockResolvedValue();

			// Act
			await scheduler.handleExpiredTokenCleanup();

			// Assert
			expect(refreshTokenRepository.deleteExpired).toHaveBeenCalledWith();
			expect(refreshTokenRepository.deleteExpired).toHaveBeenCalledTimes(1);
		});

		it("성공 시 적절한 로그를 남겨야 한다", async () => {
			// Arrange
			refreshTokenRepository.deleteExpired.mockResolvedValue();

			// Act
			await scheduler.handleExpiredTokenCleanup();

			// Assert
			expect(logger.log).toHaveBeenCalledTimes(2);
			expect(logger.log).toHaveBeenNthCalledWith(
				1,
				"=== Expired Token Cleanup Started ===",
			);
			expect(logger.log).toHaveBeenNthCalledWith(
				2,
				"Expired tokens cleaned up successfully",
			);
		});

		it("deleteExpired() 실패 시 에러를 로깅해야 한다", async () => {
			// Arrange
			const error = new Error("Database connection failed");
			refreshTokenRepository.deleteExpired.mockRejectedValue(error);

			// Act
			await scheduler.handleExpiredTokenCleanup();

			// Assert
			// 1. 시작 로그는 호출됨
			expect(logger.log).toHaveBeenCalledWith(
				"=== Expired Token Cleanup Started ===",
			);

			// 2. 에러 로그 호출됨
			expect(logger.error).toHaveBeenCalledWith(
				"Expired token cleanup failed: Database connection failed",
				error.stack,
			);

			// 3. 성공 로그는 호출되지 않음
			expect(logger.log).not.toHaveBeenCalledWith(
				"Expired tokens cleaned up successfully",
			);
		});

		it("에러 발생 시에도 Cron Job이 크래시하지 않아야 한다", async () => {
			// Arrange
			const error = new Error("Unexpected error");
			refreshTokenRepository.deleteExpired.mockRejectedValue(error);

			// Act & Assert
			// 에러가 throw되지 않고 정상적으로 완료되어야 함
			await expect(
				scheduler.handleExpiredTokenCleanup(),
			).resolves.toBeUndefined();

			// 에러는 로깅만 되고 re-throw되지 않음
			expect(logger.error).toHaveBeenCalled();
		});
	});
});

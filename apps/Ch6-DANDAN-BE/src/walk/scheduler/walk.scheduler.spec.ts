import type { LoggerService } from "@nestjs/common";
import type { TestingModule } from "@nestjs/testing";
import { Test } from "@nestjs/testing";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { DailyZoneCheckRepository } from "../repository/daily-zone-check.repository";
import { WalkScheduler } from "./walk.scheduler";

describe("WalkScheduler", () => {
	let scheduler: WalkScheduler;
	let dailyZoneCheckRepository: jest.Mocked<DailyZoneCheckRepository>;
	let logger: jest.Mocked<LoggerService>;

	beforeEach(async () => {
		// Mock DailyZoneCheckRepository
		const mockDailyZoneCheckRepository = {
			deleteOldRecords: jest.fn(),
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
				WalkScheduler,
				{
					provide: DailyZoneCheckRepository,
					useValue: mockDailyZoneCheckRepository,
				},
				{
					provide: WINSTON_MODULE_NEST_PROVIDER,
					useValue: mockLogger,
				},
			],
		}).compile();

		scheduler = module.get<WalkScheduler>(WalkScheduler);
		dailyZoneCheckRepository = module.get(DailyZoneCheckRepository);
		logger = module.get(WINSTON_MODULE_NEST_PROVIDER);
	});

	afterEach(() => {
		jest.clearAllMocks();
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// handleDailyZoneCheckCleanup() - @Cron('5 0 * * *')
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("handleDailyZoneCheckCleanup()", () => {
		it("매일 자정 5분에 어제 이전 데이터를 성공적으로 삭제해야 한다", async () => {
			// Arrange
			const deletedCount = 42;
			dailyZoneCheckRepository.deleteOldRecords.mockResolvedValue(deletedCount);

			// Act
			await scheduler.handleDailyZoneCheckCleanup();

			// Assert
			// 1. 시작 로그
			expect(logger.log).toHaveBeenCalledWith(
				"=== Daily Zone Check Cleanup Started ===",
			);

			// 2. Repository 메서드 호출
			expect(dailyZoneCheckRepository.deleteOldRecords).toHaveBeenCalledTimes(
				1,
			);

			// 3. 성공 로그 (삭제된 레코드 수 포함)
			expect(logger.log).toHaveBeenCalledWith(
				"Daily zone check cleanup completed: 42 records deleted",
			);

			// 4. 에러 로그가 호출되지 않았는지 확인
			expect(logger.error).not.toHaveBeenCalled();
		});

		it("dailyZoneCheckRepository.deleteOldRecords() 호출을 검증해야 한다", async () => {
			// Arrange
			dailyZoneCheckRepository.deleteOldRecords.mockResolvedValue(10);

			// Act
			await scheduler.handleDailyZoneCheckCleanup();

			// Assert
			expect(dailyZoneCheckRepository.deleteOldRecords).toHaveBeenCalledTimes(
				1,
			);

			// beforeDate 인자가 Date 객체인지 확인
			const callArgs =
				dailyZoneCheckRepository.deleteOldRecords.mock.calls[0][0];
			expect(callArgs).toBeInstanceOf(Date);
		});

		it("정확한 날짜 계산 (어제 23:59:59.999)을 검증해야 한다", async () => {
			// Arrange
			dailyZoneCheckRepository.deleteOldRecords.mockResolvedValue(5);

			// Act
			await scheduler.handleDailyZoneCheckCleanup();

			// Assert
			const callArgs =
				dailyZoneCheckRepository.deleteOldRecords.mock.calls[0][0];

			// 1. Date 객체인지 확인
			expect(callArgs).toBeInstanceOf(Date);

			// 2. 시간이 23:59:59.999인지 확인
			expect(callArgs.getHours()).toBe(23);
			expect(callArgs.getMinutes()).toBe(59);
			expect(callArgs.getSeconds()).toBe(59);
			expect(callArgs.getMilliseconds()).toBe(999);

			// 3. 어제 날짜인지 확인 (현재 날짜 - 1일)
			const today = new Date();
			const yesterday = new Date(today);
			yesterday.setDate(yesterday.getDate() - 1);

			// 날짜만 비교 (연/월/일)
			expect(callArgs.getFullYear()).toBe(yesterday.getFullYear());
			expect(callArgs.getMonth()).toBe(yesterday.getMonth());
			expect(callArgs.getDate()).toBe(yesterday.getDate());
		});

		it("삭제된 레코드 수를 로그에 포함해야 한다", async () => {
			// Arrange
			const deletedCount = 123;
			dailyZoneCheckRepository.deleteOldRecords.mockResolvedValue(deletedCount);

			// Act
			await scheduler.handleDailyZoneCheckCleanup();

			// Assert
			expect(logger.log).toHaveBeenCalledWith(
				`Daily zone check cleanup completed: ${deletedCount} records deleted`,
			);
		});

		it("deleteOldRecords() 실패 시 에러를 로깅해야 한다", async () => {
			// Arrange
			const error = new Error("Database error");
			dailyZoneCheckRepository.deleteOldRecords.mockRejectedValue(error);

			// Act
			await scheduler.handleDailyZoneCheckCleanup();

			// Assert
			// 1. 시작 로그는 호출됨
			expect(logger.log).toHaveBeenCalledWith(
				"=== Daily Zone Check Cleanup Started ===",
			);

			// 2. 에러 로그 호출됨
			expect(logger.error).toHaveBeenCalledWith(
				"Daily zone check cleanup failed: Database error",
				error.stack,
			);

			// 3. 성공 로그는 호출되지 않음
			expect(logger.log).not.toHaveBeenCalledWith(
				expect.stringContaining("completed"),
			);
		});

		it("에러 발생 시에도 Cron Job이 크래시하지 않아야 한다", async () => {
			// Arrange
			const error = new Error("Unexpected error");
			dailyZoneCheckRepository.deleteOldRecords.mockRejectedValue(error);

			// Act & Assert
			// 에러가 throw되지 않고 정상적으로 완료되어야 함
			await expect(
				scheduler.handleDailyZoneCheckCleanup(),
			).resolves.toBeUndefined();

			// 에러는 로깅만 되고 re-throw되지 않음
			expect(logger.error).toHaveBeenCalled();
		});
	});
});

import type { LoggerService } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { RedisCacheService } from "../service/redis-cache.service";
import {
	ConquestEventListener,
	type ScoreAcquiredEvent,
} from "./conquest-event.listener";

describe("ConquestEventListener", () => {
	let listener: ConquestEventListener;
	let cacheService: jest.Mocked<RedisCacheService>;
	let logger: jest.Mocked<LoggerService>;

	beforeEach(async () => {
		// Mock RedisCacheService
		const mockCacheService = {
			invalidateRankings: jest.fn().mockResolvedValue(undefined),
			invalidateZoneStatus: jest.fn().mockResolvedValue(undefined),
			invalidateUserRank: jest.fn().mockResolvedValue(undefined),
			invalidateTeamCache: jest.fn().mockResolvedValue(undefined),
			invalidateAllForPeriod: jest.fn().mockResolvedValue(undefined),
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
				ConquestEventListener,
				{
					provide: RedisCacheService,
					useValue: mockCacheService,
				},
				{
					provide: WINSTON_MODULE_NEST_PROVIDER,
					useValue: mockLogger,
				},
			],
		}).compile();

		listener = module.get<ConquestEventListener>(ConquestEventListener);
		cacheService = module.get(
			RedisCacheService,
		) as jest.Mocked<RedisCacheService>;
		logger = module.get(
			WINSTON_MODULE_NEST_PROVIDER,
		) as jest.Mocked<LoggerService>;
	});

	afterEach(() => {
		jest.clearAllMocks();
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// handleScoreAcquired()
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("handleScoreAcquired()", () => {
		const mockEvent: ScoreAcquiredEvent = {
			userId: "user-123",
			periodId: "period-456",
			zoneId: 1,
			teamId: "team-white-789",
			points: 1,
		};

		it("점수 획득 이벤트 발생 시 관련된 모든 캐시를 병렬로 무효화해야 한다", async () => {
			// Arrange
			// Mock은 beforeEach에서 설정됨

			// Act
			await listener.handleScoreAcquired(mockEvent);

			// Assert
			// 1. 이벤트 처리 시작 로그
			expect(logger.log).toHaveBeenCalledWith(
				`Handling score.acquired event: user=${mockEvent.userId}, period=${mockEvent.periodId}, zone=${mockEvent.zoneId}`,
			);

			// 2. 4가지 캐시 무효화 호출 검증
			expect(cacheService.invalidateRankings).toHaveBeenCalledWith(
				mockEvent.periodId,
			);
			expect(cacheService.invalidateZoneStatus).toHaveBeenCalledWith(
				mockEvent.periodId,
			);
			expect(cacheService.invalidateUserRank).toHaveBeenCalledWith(
				mockEvent.periodId,
				mockEvent.userId,
			);
			expect(cacheService.invalidateTeamCache).toHaveBeenCalledWith(
				mockEvent.periodId,
				mockEvent.teamId,
			);

			// 3. 성공 로그
			expect(logger.log).toHaveBeenCalledWith(
				`Successfully invalidated caches for period: ${mockEvent.periodId}`,
			);

			// 4. 총 로그 호출 횟수 (시작 + 성공)
			expect(logger.log).toHaveBeenCalledTimes(2);

			// 5. 에러 로그가 호출되지 않았는지 확인
			expect(logger.error).not.toHaveBeenCalled();
		});

		it("점수 획득 이벤트 처리 시 일부 캐시 무효화가 실패해도 나머지는 정상 처리되어야 한다", async () => {
			// Arrange
			// invalidateUserRank만 실패
			cacheService.invalidateUserRank.mockRejectedValueOnce(
				new Error("Redis connection failed"),
			);

			// Spy on Promise.allSettled to verify it's used
			const allSettledSpy = jest.spyOn(Promise, "allSettled");

			// Act
			await listener.handleScoreAcquired(mockEvent);

			// Assert
			// 1. Promise.allSettled가 호출되었는지 확인 (Promise.all이 아님)
			expect(allSettledSpy).toHaveBeenCalledTimes(1);

			// 2. 모든 캐시 무효화 메서드가 호출되었는지 확인 (실패해도 다른 작업 계속)
			expect(cacheService.invalidateRankings).toHaveBeenCalled();
			expect(cacheService.invalidateZoneStatus).toHaveBeenCalled();
			expect(cacheService.invalidateUserRank).toHaveBeenCalled();
			expect(cacheService.invalidateTeamCache).toHaveBeenCalled();

			// 3. 성공 로그는 여전히 출력됨 (일부 실패는 무시)
			expect(logger.log).toHaveBeenCalledWith(
				`Successfully invalidated caches for period: ${mockEvent.periodId}`,
			);

			// 4. 에러 로그는 호출되지 않음 (Promise.allSettled는 reject를 catch로 전달하지 않음)
			expect(logger.error).not.toHaveBeenCalled();

			// Cleanup
			allSettledSpy.mockRestore();
		});

		it("점수 획득 이벤트 처리 중 예외 발생 시 에러 로그를 남기고 throw하지 않아야 한다", async () => {
			// Arrange
			const error = new Error("Critical cache error");
			// Promise.allSettled 자체가 throw하는 경우를 시뮬레이션하기 위해
			// cacheService 메서드를 완전히 실패하도록 설정
			cacheService.invalidateRankings.mockImplementationOnce(() => {
				throw error;
			});

			// Act & Assert
			// 에러가 throw되지 않아야 함 (async event handler는 절대 throw하지 않음)
			await expect(
				listener.handleScoreAcquired(mockEvent),
			).resolves.not.toThrow();

			// 에러 로그가 호출되었는지 확인
			expect(logger.error).toHaveBeenCalledWith(
				`Error handling score.acquired event: ${error.message}`,
				error.stack,
			);
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// handlePeriodCompleted()
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("handlePeriodCompleted()", () => {
		const mockEvent = {
			periodId: "period-456",
		};

		it("정복전 기간 종료 이벤트 발생 시 해당 기간의 모든 캐시를 무효화해야 한다", async () => {
			// Arrange
			// Mock은 beforeEach에서 설정됨

			// Act
			await listener.handlePeriodCompleted(mockEvent);

			// Assert
			// 1. 이벤트 처리 시작 로그
			expect(logger.log).toHaveBeenCalledWith(
				`Handling period.completed event: ${mockEvent.periodId}`,
			);

			// 2. 모든 캐시 무효화 호출
			expect(cacheService.invalidateAllForPeriod).toHaveBeenCalledWith(
				mockEvent.periodId,
			);
			expect(cacheService.invalidateAllForPeriod).toHaveBeenCalledTimes(1);

			// 3. 성공 로그
			expect(logger.log).toHaveBeenCalledWith(
				`Cleared all caches for period: ${mockEvent.periodId}`,
			);

			// 4. 총 로그 호출 횟수 (시작 + 성공)
			expect(logger.log).toHaveBeenCalledTimes(2);

			// 5. 에러 로그가 호출되지 않았는지 확인
			expect(logger.error).not.toHaveBeenCalled();
		});

		it("정복전 기간 종료 이벤트 처리 중 예외 발생 시 에러 로그를 남기고 throw하지 않아야 한다", async () => {
			// Arrange
			const error = new Error("Cache invalidation failed");
			cacheService.invalidateAllForPeriod.mockRejectedValueOnce(error);

			// Act & Assert
			// 에러가 throw되지 않아야 함
			await expect(
				listener.handlePeriodCompleted(mockEvent),
			).resolves.not.toThrow();

			// 에러 로그가 호출되었는지 확인
			expect(logger.error).toHaveBeenCalledWith(
				`Error handling period.completed event: ${error.message}`,
				error.stack,
			);
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// handlePeriodStarted()
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("handlePeriodStarted()", () => {
		const mockEvent = {
			periodId: "period-789",
		};

		it("정복전 기간 시작 이벤트 발생 시 로그만 남기고 추가 작업은 수행하지 않아야 한다", async () => {
			// Arrange
			// Mock은 beforeEach에서 설정됨

			// Act
			await listener.handlePeriodStarted(mockEvent);

			// Assert
			// 1. 이벤트 처리 시작 로그
			expect(logger.log).toHaveBeenCalledWith(
				`Handling period.started event: ${mockEvent.periodId}`,
			);

			// 2. 기간 시작 로그
			expect(logger.log).toHaveBeenCalledWith(
				`New period started: ${mockEvent.periodId}`,
			);

			// 3. 총 로그 호출 횟수 (시작 + 완료)
			expect(logger.log).toHaveBeenCalledTimes(2);

			// 4. 캐시 서비스 메서드가 호출되지 않았는지 확인 (no-op)
			expect(cacheService.invalidateRankings).not.toHaveBeenCalled();
			expect(cacheService.invalidateZoneStatus).not.toHaveBeenCalled();
			expect(cacheService.invalidateUserRank).not.toHaveBeenCalled();
			expect(cacheService.invalidateTeamCache).not.toHaveBeenCalled();
			expect(cacheService.invalidateAllForPeriod).not.toHaveBeenCalled();

			// 5. 에러 로그가 호출되지 않았는지 확인
			expect(logger.error).not.toHaveBeenCalled();
		});
	});
});

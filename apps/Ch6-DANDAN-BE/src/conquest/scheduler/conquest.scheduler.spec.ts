import type { LoggerService } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { ConquestPeriodStatus } from "../entity/conquest-period.entity";
import { ConquestService } from "../service/conquest.service";
import { RedisCacheService } from "../service/redis-cache.service";
import { ConquestScheduler } from "./conquest.scheduler";

describe("ConquestScheduler", () => {
	let scheduler: ConquestScheduler;
	let conquestService: jest.Mocked<ConquestService>;
	let cacheService: jest.Mocked<RedisCacheService>;
	let logger: jest.Mocked<LoggerService>;

	beforeEach(async () => {
		// Mock ConquestService
		const mockConquestService = {
			getCurrentPeriod: jest.fn(),
			completePeriod: jest.fn(),
			createRankSnapshots: jest.fn(),
			startNewPeriod: jest.fn(),
			copyTeamAssignmentsToNewPeriod: jest.fn(),
			syncAllAggregations: jest.fn(),
			getAllTeams: jest.fn(),
			getTeamStats: jest.fn(),
			getOverallRanking: jest.fn(),
			getTeamsRanking: jest.fn(),
			getZonesConquestStatus: jest.fn(),
		};

		// Mock RedisCacheService
		const mockCacheService = {
			invalidateAllForPeriod: jest.fn().mockResolvedValue(undefined),
		};

		// Mock Logger
		const mockLogger = {
			log: jest.fn(),
			debug: jest.fn(),
			warn: jest.fn(),
			error: jest.fn(),
		};

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				ConquestScheduler,
				{
					provide: ConquestService,
					useValue: mockConquestService,
				},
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

		scheduler = module.get<ConquestScheduler>(ConquestScheduler);
		conquestService = module.get(
			ConquestService,
		) as jest.Mocked<ConquestService>;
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
	// handlePeriodTransition() - @Cron('0 0 * * 1')
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("handlePeriodTransition()", () => {
		const mockCurrentPeriod = {
			id: "period-old-123",
			weekIndex: 10,
			startDate: new Date("2025-10-27"),
			endDate: new Date("2025-11-03"),
			status: ConquestPeriodStatus.ACTIVE,
			createdAt: new Date("2025-10-27"),
			updatedAt: new Date("2025-10-27"),
		};

		const mockNewPeriod = {
			id: "period-new-456",
			weekIndex: 11,
			startDate: new Date("2025-11-03"),
			endDate: new Date("2025-11-10"),
			status: ConquestPeriodStatus.ACTIVE,
			createdAt: new Date("2025-11-03"),
			updatedAt: new Date("2025-11-03"),
		};

		it("매주 월요일 00시에 정복전 기간 전환을 성공적으로 완료해야 한다", async () => {
			// Arrange
			conquestService.getCurrentPeriod.mockResolvedValue(mockCurrentPeriod);
			conquestService.completePeriod.mockResolvedValue(undefined);
			conquestService.createRankSnapshots.mockResolvedValue(undefined);
			conquestService.startNewPeriod.mockResolvedValue(mockNewPeriod);
			conquestService.copyTeamAssignmentsToNewPeriod.mockResolvedValue(
				undefined,
			);

			// Act
			await scheduler.handlePeriodTransition();

			// Assert
			// 1. getCurrentPeriod 호출
			expect(conquestService.getCurrentPeriod).toHaveBeenCalledTimes(1);

			// 2. completePeriod 호출
			expect(conquestService.completePeriod).toHaveBeenCalledWith(
				mockCurrentPeriod.id,
			);

			// 3. createRankSnapshots 호출
			expect(conquestService.createRankSnapshots).toHaveBeenCalledWith(
				mockCurrentPeriod.id,
			);

			// 4. startNewPeriod 호출
			expect(conquestService.startNewPeriod).toHaveBeenCalledTimes(1);

			// 5. copyTeamAssignmentsToNewPeriod 호출
			expect(
				conquestService.copyTeamAssignmentsToNewPeriod,
			).toHaveBeenCalledWith(mockCurrentPeriod.id, mockNewPeriod.id);

			// 6. 캐시 무효화 (old + new period)
			expect(cacheService.invalidateAllForPeriod).toHaveBeenCalledWith(
				mockCurrentPeriod.id,
			);
			expect(cacheService.invalidateAllForPeriod).toHaveBeenCalledWith(
				mockNewPeriod.id,
			);
			expect(cacheService.invalidateAllForPeriod).toHaveBeenCalledTimes(2);

			// 7. 로그 메시지 검증
			expect(logger.log).toHaveBeenCalledWith(
				"=== Period Transition Started ===",
			);
			expect(logger.log).toHaveBeenCalledWith(
				`Current period: ${mockCurrentPeriod.id} (Week ${mockCurrentPeriod.weekIndex})`,
			);
			expect(logger.log).toHaveBeenCalledWith(
				"Step 1: Completing current period...",
			);
			expect(logger.log).toHaveBeenCalledWith(
				"Step 2: Creating rank snapshots...",
			);
			expect(logger.log).toHaveBeenCalledWith("Step 3: Starting new period...");
			expect(logger.log).toHaveBeenCalledWith(
				`New period created: ${mockNewPeriod.id} (Week ${mockNewPeriod.weekIndex})`,
			);
			expect(logger.log).toHaveBeenCalledWith(
				"Step 4: Copying team assignments to new period...",
			);
			expect(logger.log).toHaveBeenCalledWith(
				"Step 5: Invalidating all caches...",
			);
			expect(logger.log).toHaveBeenCalledWith(
				`=== Period Transition Completed Successfully (Week ${mockCurrentPeriod.weekIndex} → Week ${mockNewPeriod.weekIndex}) ===`,
			);

			// 8. 에러 로그가 호출되지 않았는지 확인
			expect(logger.error).not.toHaveBeenCalled();
		});

		it("기간 전환 중 단계별 진행상황을 로그로 남겨야 한다", async () => {
			// Arrange
			conquestService.getCurrentPeriod.mockResolvedValue(mockCurrentPeriod);
			conquestService.startNewPeriod.mockResolvedValue(mockNewPeriod);

			// Act
			await scheduler.handlePeriodTransition();

			// Assert
			// 로그 호출 횟수: Start + Current period + Step 1-5 + New period created + Completed = 9
			expect(logger.log).toHaveBeenCalled();
			expect(logger.log.mock.calls.length).toBeGreaterThanOrEqual(9);

			// 각 주요 단계가 로그에 포함되어 있는지 확인
			const logMessages = logger.log.mock.calls.map((call) => call[0]);
			expect(logMessages).toContain("=== Period Transition Started ===");
			expect(logMessages).toContain("Step 1: Completing current period...");
			expect(logMessages).toContain("Step 2: Creating rank snapshots...");
			expect(logMessages).toContain("Step 3: Starting new period...");
			expect(logMessages).toContain(
				"Step 4: Copying team assignments to new period...",
			);
			expect(logMessages).toContain("Step 5: Invalidating all caches...");
			expect(
				logMessages.some((msg) =>
					msg.includes("Period Transition Completed Successfully"),
				),
			).toBe(true);
		});

		it("getCurrentPeriod 실패 시 에러를 로깅하고 나머지 단계를 실행하지 않아야 한다", async () => {
			// Arrange
			const error = new Error("Database connection failed");
			conquestService.getCurrentPeriod.mockRejectedValue(error);

			// Act
			await scheduler.handlePeriodTransition();

			// Assert
			// 1. 에러 로그 호출
			expect(logger.error).toHaveBeenCalledWith(
				`Period transition failed: ${error.message}`,
				error.stack,
			);

			// 2. 후속 메서드가 호출되지 않았는지 확인
			expect(conquestService.completePeriod).not.toHaveBeenCalled();
			expect(conquestService.createRankSnapshots).not.toHaveBeenCalled();
			expect(conquestService.startNewPeriod).not.toHaveBeenCalled();
			expect(
				conquestService.copyTeamAssignmentsToNewPeriod,
			).not.toHaveBeenCalled();
			expect(cacheService.invalidateAllForPeriod).not.toHaveBeenCalled();
		});

		it("completePeriod 실패 시 에러를 로깅하고 나머지 단계를 실행하지 않아야 한다", async () => {
			// Arrange
			const error = new Error("Complete period failed");
			conquestService.getCurrentPeriod.mockResolvedValue(mockCurrentPeriod);
			conquestService.completePeriod.mockRejectedValue(error);

			// Act
			await scheduler.handlePeriodTransition();

			// Assert
			// 1. 에러 로그 호출
			expect(logger.error).toHaveBeenCalledWith(
				`Period transition failed: ${error.message}`,
				error.stack,
			);

			// 2. completePeriod는 호출됨
			expect(conquestService.completePeriod).toHaveBeenCalled();

			// 3. 후속 메서드가 호출되지 않았는지 확인
			expect(conquestService.createRankSnapshots).not.toHaveBeenCalled();
			expect(conquestService.startNewPeriod).not.toHaveBeenCalled();
			expect(
				conquestService.copyTeamAssignmentsToNewPeriod,
			).not.toHaveBeenCalled();
		});

		it("캐시 무효화 실패 시에도 에러를 로깅해야 한다", async () => {
			// Arrange
			const error = new Error("Redis connection timeout");
			conquestService.getCurrentPeriod.mockResolvedValue(mockCurrentPeriod);
			conquestService.startNewPeriod.mockResolvedValue(mockNewPeriod);
			cacheService.invalidateAllForPeriod.mockRejectedValue(error);

			// Act
			await scheduler.handlePeriodTransition();

			// Assert
			// 캐시 무효화 실패 시 에러 로그 호출
			expect(logger.error).toHaveBeenCalledWith(
				`Period transition failed: ${error.message}`,
				error.stack,
			);
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// handleAggregationSync() - @Cron(CronExpression.EVERY_HOUR)
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("handleAggregationSync()", () => {
		const mockCurrentPeriod = {
			id: "period-123",
			weekIndex: 10,
		};

		it("매시간 정각에 집계 테이블 동기화를 성공적으로 완료해야 한다", async () => {
			// Arrange
			conquestService.getCurrentPeriod.mockResolvedValue(
				mockCurrentPeriod as any,
			);
			conquestService.syncAllAggregations.mockResolvedValue(undefined);

			// Act
			await scheduler.handleAggregationSync();

			// Assert
			// 1. getCurrentPeriod 호출
			expect(conquestService.getCurrentPeriod).toHaveBeenCalledTimes(1);

			// 2. syncAllAggregations 호출
			expect(conquestService.syncAllAggregations).toHaveBeenCalledWith(
				mockCurrentPeriod.id,
			);

			// 3. 로그 메시지 검증
			expect(logger.debug).toHaveBeenCalledWith(
				"=== Aggregation Sync Started ===",
			);
			expect(logger.debug).toHaveBeenCalledWith(
				`Aggregation sync completed for period ${mockCurrentPeriod.id} (Week ${mockCurrentPeriod.weekIndex})`,
			);

			// 4. 에러 로그가 호출되지 않았는지 확인
			expect(logger.error).not.toHaveBeenCalled();
		});

		it("집계 동기화 실패 시 에러를 로깅해야 한다", async () => {
			// Arrange
			const error = new Error("Aggregation sync failed");
			conquestService.getCurrentPeriod.mockResolvedValue(
				mockCurrentPeriod as any,
			);
			conquestService.syncAllAggregations.mockRejectedValue(error);

			// Act
			await scheduler.handleAggregationSync();

			// Assert
			// 에러 로그 호출
			expect(logger.error).toHaveBeenCalledWith(
				`Aggregation sync failed: ${error.message}`,
				error.stack,
			);

			// Cron job은 crash하지 않음 (에러가 throw되지 않음)
			// 테스트가 에러 없이 완료됨
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// handleCacheWarmup() - @Cron(CronExpression.EVERY_5_MINUTES)
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("handleCacheWarmup()", () => {
		const mockCurrentPeriod = {
			id: "period-123",
			weekIndex: 10,
		};

		const mockTeams = [
			{ id: "team-white", teamName: "white" },
			{ id: "team-blue", teamName: "blue" },
		];

		it("5분마다 자주 조회되는 캐시를 워밍업해야 한다", async () => {
			// Arrange
			conquestService.getCurrentPeriod.mockResolvedValue(
				mockCurrentPeriod as any,
			);
			conquestService.getAllTeams.mockResolvedValue(mockTeams as any);
			conquestService.getTeamStats.mockResolvedValue({} as any);
			conquestService.getOverallRanking.mockResolvedValue({} as any);
			conquestService.getTeamsRanking.mockResolvedValue([] as any);
			conquestService.getZonesConquestStatus.mockResolvedValue([] as any);

			// Act
			await scheduler.handleCacheWarmup();

			// Assert
			// 1. getCurrentPeriod 호출
			expect(conquestService.getCurrentPeriod).toHaveBeenCalledTimes(1);

			// 2. getAllTeams 호출
			expect(conquestService.getAllTeams).toHaveBeenCalledTimes(1);

			// 3. 각 팀에 대해 getTeamStats 호출 (2번)
			expect(conquestService.getTeamStats).toHaveBeenCalledWith(
				mockCurrentPeriod.id,
				"team-white",
			);
			expect(conquestService.getTeamStats).toHaveBeenCalledWith(
				mockCurrentPeriod.id,
				"team-blue",
			);
			expect(conquestService.getTeamStats).toHaveBeenCalledTimes(2);

			// 4. getOverallRanking 호출 (첫 페이지, 40개)
			expect(conquestService.getOverallRanking).toHaveBeenCalledWith(
				mockCurrentPeriod.id,
				1,
				40,
			);

			// 5. getTeamsRanking 호출
			expect(conquestService.getTeamsRanking).toHaveBeenCalledWith(
				mockCurrentPeriod.id,
			);

			// 6. getZonesConquestStatus 호출
			expect(conquestService.getZonesConquestStatus).toHaveBeenCalledWith(
				mockCurrentPeriod.id,
			);

			// 7. 로그 메시지 검증
			expect(logger.debug).toHaveBeenCalledWith("=== Cache Warmup Started ===");
			expect(logger.debug).toHaveBeenCalledWith(
				`Cache warmup completed for ${mockTeams.length} teams + overall ranking + teams ranking + zone status`,
			);

			// 8. 에러 로그가 호출되지 않았는지 확인
			expect(logger.error).not.toHaveBeenCalled();
		});

		it("특정 팀 통계 캐시 워밍업 실패 시 경고 로그를 남기고 나머지는 계속 진행해야 한다", async () => {
			// Arrange
			const error = new Error("Team stats cache failed");
			conquestService.getCurrentPeriod.mockResolvedValue(
				mockCurrentPeriod as any,
			);
			conquestService.getAllTeams.mockResolvedValue(mockTeams as any);
			conquestService.getTeamStats
				.mockResolvedValueOnce({} as any) // white team 성공
				.mockRejectedValueOnce(error); // blue team 실패
			conquestService.getOverallRanking.mockResolvedValue({} as any);
			conquestService.getTeamsRanking.mockResolvedValue([] as any);
			conquestService.getZonesConquestStatus.mockResolvedValue([] as any);

			// Act
			await scheduler.handleCacheWarmup();

			// Assert
			// 1. 경고 로그 호출 (blue team 실패)
			expect(logger.warn).toHaveBeenCalledWith(
				`Cache warmup failed for team blue: ${error.message}`,
			);

			// 2. 나머지 워밍업 작업은 계속 진행
			expect(conquestService.getOverallRanking).toHaveBeenCalled();
			expect(conquestService.getTeamsRanking).toHaveBeenCalled();
			expect(conquestService.getZonesConquestStatus).toHaveBeenCalled();

			// 3. 최종 완료 로그
			expect(logger.debug).toHaveBeenCalledWith(
				`Cache warmup completed for ${mockTeams.length} teams + overall ranking + teams ranking + zone status`,
			);

			// 4. 에러 로그는 호출되지 않음 (warn만 호출)
			expect(logger.error).not.toHaveBeenCalled();
		});

		it("캐시 워밍업 전체가 실패해도 에러를 로깅하고 크론잡은 계속 실행되어야 한다", async () => {
			// Arrange
			const error = new Error("getCurrentPeriod failed");
			conquestService.getCurrentPeriod.mockRejectedValue(error);

			// Act
			await scheduler.handleCacheWarmup();

			// Assert
			// 에러 로그 호출
			expect(logger.error).toHaveBeenCalledWith(
				`Cache warmup failed: ${error.message}`,
				error.stack,
			);

			// Cron job은 crash하지 않음
		});

		it("모든 캐시 워밍업 작업이 병렬로 실행되어야 한다", async () => {
			// Arrange
			conquestService.getCurrentPeriod.mockResolvedValue(
				mockCurrentPeriod as any,
			);
			conquestService.getAllTeams.mockResolvedValue(mockTeams as any);

			// Promise.allSettled 스파이
			const allSettledSpy = jest.spyOn(Promise, "allSettled");

			// Act
			await scheduler.handleCacheWarmup();

			// Assert
			// Promise.allSettled가 호출되었는지 확인
			expect(allSettledSpy).toHaveBeenCalledTimes(1);

			// 호출된 promises 개수: 2 teams + 1 overall + 1 teams + 1 zones = 5
			const promises = allSettledSpy.mock.calls[0][0];
			expect(promises).toHaveLength(5);

			// Cleanup
			allSettledSpy.mockRestore();
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// handleDailyCleanup() - @Cron('5 0 * * *')
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("handleDailyCleanup()", () => {
		it("매일 자정 5분에 일일 정리 작업을 실행해야 한다 (현재는 no-op)", async () => {
			// Act
			await scheduler.handleDailyCleanup();

			// Assert
			// 1. 시작 로그
			expect(logger.debug).toHaveBeenCalledWith(
				"=== Daily Cleanup Started ===",
			);

			// 2. no-op 로그
			expect(logger.debug).toHaveBeenCalledWith(
				"Daily cleanup completed (no-op for now)",
			);

			// 3. 에러 로그가 호출되지 않았는지 확인
			expect(logger.error).not.toHaveBeenCalled();
		});
	});
});

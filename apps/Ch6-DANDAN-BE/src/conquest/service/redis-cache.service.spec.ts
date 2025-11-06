import { REDIS_CLIENT } from "@config/redis.provider";
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import { Test, TestingModule } from "@nestjs/testing";
import type { Cache } from "cache-manager";
import type Redis from "ioredis";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { RedisCacheService, type TtlType } from "./redis-cache.service";

describe("RedisCacheService", () => {
	let service: RedisCacheService;
	let cacheManager: jest.Mocked<Cache>;
	let redisClient: jest.Mocked<Redis>;
	let logger: jest.Mocked<any>;

	beforeEach(async () => {
		// Mock Dependencies
		const mockCacheManager = {
			get: jest.fn(),
			set: jest.fn(),
			del: jest.fn(),
		};

		const mockRedisClient = {
			scan: jest.fn(),
			del: jest.fn(),
		};

		const mockLogger = {
			debug: jest.fn(),
			log: jest.fn(),
			error: jest.fn(),
		};

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				RedisCacheService,
				{
					provide: CACHE_MANAGER,
					useValue: mockCacheManager,
				},
				{
					provide: REDIS_CLIENT,
					useValue: mockRedisClient,
				},
				{
					provide: WINSTON_MODULE_NEST_PROVIDER,
					useValue: mockLogger,
				},
			],
		}).compile();

		service = module.get<RedisCacheService>(RedisCacheService);
		cacheManager = module.get(CACHE_MANAGER);
		redisClient = module.get(REDIS_CLIENT);
		logger = module.get(WINSTON_MODULE_NEST_PROVIDER);
	});

	afterEach(() => {
		jest.clearAllMocks();
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// Core Generic Methods
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("get()", () => {
		it("캐시 HIT 시 데이터를 반환하고 로그를 남겨야 한다", async () => {
			// Arrange
			const mockData = { userId: "user-123", score: 100 };
			cacheManager.get.mockResolvedValue(mockData);

			// Act
			const result = await service.get<typeof mockData>(
				"team-ranking",
				"period-1",
				"team-1",
			);

			// Assert
			expect(result).toEqual(mockData);
			expect(cacheManager.get).toHaveBeenCalledWith(
				"conquest:team-ranking:period-1:team-1",
			);
			expect(logger.debug).toHaveBeenCalledWith(
				"Cache HIT: conquest:team-ranking:period-1:team-1",
			);
		});

		it("캐시 MISS 시 null을 반환하고 로그를 남겨야 한다", async () => {
			// Arrange
			cacheManager.get.mockResolvedValue(null);

			// Act
			const result = await service.get("team-ranking", "period-1", "team-1");

			// Assert
			expect(result).toBeNull();
			expect(cacheManager.get).toHaveBeenCalledWith(
				"conquest:team-ranking:period-1:team-1",
			);
			expect(logger.debug).toHaveBeenCalledWith(
				"Cache MISS: conquest:team-ranking:period-1:team-1",
			);
		});

		it("캐시 조회 실패 시 null을 반환하고 에러 로그를 남겨야 한다", async () => {
			// Arrange
			const error = new Error("Redis connection failed");
			cacheManager.get.mockRejectedValue(error);

			// Act
			const result = await service.get("team-ranking", "period-1", "team-1");

			// Assert
			expect(result).toBeNull();
			expect(logger.error).toHaveBeenCalledWith(
				"Cache GET error: Redis connection failed",
				error.stack,
			);
		});
	});

	describe("set()", () => {
		it("데이터를 저장하고 TTL을 적용해야 한다", async () => {
			// Arrange
			const mockData = { score: 100 };
			cacheManager.set.mockResolvedValue(undefined);

			// Act
			await service.set("team-ranking", mockData, "period-1", "team-1");

			// Assert
			expect(cacheManager.set).toHaveBeenCalledWith(
				"conquest:team-ranking:period-1:team-1",
				mockData,
				300000, // 5분 = 300초 * 1000ms
			);
			expect(logger.debug).toHaveBeenCalledWith(
				"Cache SET: conquest:team-ranking:period-1:team-1 (TTL: 300s)",
			);
		});

		it("TTL을 초 단위에서 밀리초 단위로 변환해야 한다", async () => {
			// Arrange
			cacheManager.set.mockResolvedValue(undefined);

			// Act
			await service.set("my-rank", {}, "period-1", "user-1");

			// Assert
			expect(cacheManager.set).toHaveBeenCalledWith(
				"conquest:my-rank:period-1:user-1",
				{},
				60000, // 1분 = 60초 * 1000ms
			);
		});

		it("캐시 저장 실패 시 에러 로그를 남겨야 한다 (throw하지 않음)", async () => {
			// Arrange
			const error = new Error("Redis write failed");
			cacheManager.set.mockRejectedValue(error);

			// Act (에러를 throw하지 않아야 함)
			await service.set("team-ranking", {}, "period-1", "team-1");

			// Assert
			expect(logger.error).toHaveBeenCalledWith(
				"Cache SET error: Redis write failed",
				error.stack,
			);
		});
	});

	describe("del()", () => {
		it("단일 캐시 키를 삭제하고 로그를 남겨야 한다", async () => {
			// Arrange
			cacheManager.del.mockResolvedValue(undefined);

			// Act
			await service.del("team-ranking", "period-1", "team-1");

			// Assert
			expect(cacheManager.del).toHaveBeenCalledWith(
				"conquest:team-ranking:period-1:team-1",
			);
			expect(logger.debug).toHaveBeenCalledWith(
				"Cache DEL: conquest:team-ranking:period-1:team-1",
			);
		});

		it("캐시 삭제 실패 시 에러 로그를 남겨야 한다", async () => {
			// Arrange
			const error = new Error("Redis delete failed");
			cacheManager.del.mockRejectedValue(error);

			// Act
			await service.del("team-ranking", "period-1", "team-1");

			// Assert
			expect(logger.error).toHaveBeenCalledWith(
				"Cache DEL error: Redis delete failed",
				error.stack,
			);
		});
	});

	describe("deletePattern()", () => {
		it("SCAN을 사용하여 패턴 매칭 키를 전부 삭제해야 한다", async () => {
			// Arrange
			// SCAN 첫 번째 호출: cursor '10', keys 3개
			redisClient.scan.mockResolvedValueOnce([
				"10",
				["key1", "key2", "key3"],
			] as any);
			// SCAN 두 번째 호출: cursor '0', keys 2개 (종료)
			redisClient.scan.mockResolvedValueOnce(["0", ["key4", "key5"]] as any);

			redisClient.del.mockResolvedValue(5 as any);

			// Act
			await service.deletePattern("team-ranking", "period-1");

			// Assert
			// SCAN 호출 검증
			expect(redisClient.scan).toHaveBeenCalledTimes(2);
			expect(redisClient.scan).toHaveBeenNthCalledWith(
				1,
				"0",
				"MATCH",
				"conquest:team-ranking:period-1:*",
				"COUNT",
				100,
			);
			expect(redisClient.scan).toHaveBeenNthCalledWith(
				2,
				"10",
				"MATCH",
				"conquest:team-ranking:period-1:*",
				"COUNT",
				100,
			);

			// DEL 호출 검증
			expect(redisClient.del).toHaveBeenCalledTimes(2);
			expect(redisClient.del).toHaveBeenNthCalledWith(
				1,
				"key1",
				"key2",
				"key3",
			);
			expect(redisClient.del).toHaveBeenNthCalledWith(2, "key4", "key5");

			// 최종 로깅 검증
			expect(logger.log).toHaveBeenCalledWith(
				"Completed pattern deletion: conquest:team-ranking:period-1:* (5 keys deleted)",
			);
		});

		it("매칭되는 키가 없을 때 DEL을 호출하지 않아야 한다", async () => {
			// Arrange
			redisClient.scan.mockResolvedValueOnce(["0", []] as any);

			// Act
			await service.deletePattern("team-ranking", "period-1");

			// Assert
			expect(redisClient.del).not.toHaveBeenCalled();
			expect(logger.log).toHaveBeenCalledWith(
				"Completed pattern deletion: conquest:team-ranking:period-1:* (0 keys deleted)",
			);
		});

		it("SCAN 실패 시 에러 로그를 남겨야 한다", async () => {
			// Arrange
			const error = new Error("SCAN failed");
			redisClient.scan.mockRejectedValue(error);

			// Act
			await service.deletePattern("team-ranking", "period-1");

			// Assert
			expect(logger.error).toHaveBeenCalledWith(
				"Cache DELETE pattern error: SCAN failed",
				error.stack,
			);
		});
	});

	describe("getKey() - private", () => {
		it("단일 파라미터로 캐시 키를 생성해야 한다", () => {
			// Act
			// biome-ignore lint/complexity/useLiteralKeys: Testing private method
			const key = service["getKey"]("period-info", "period-1");

			// Assert
			expect(key).toBe("conquest:period-info:period-1");
		});

		it("다중 파라미터로 캐시 키를 생성해야 한다", () => {
			// Act
			// biome-ignore lint/complexity/useLiteralKeys: Testing private method
			const key = service["getKey"]("team-ranking", "period-1", "team-1");

			// Assert
			expect(key).toBe("conquest:team-ranking:period-1:team-1");
		});

		it("와일드카드 패턴을 포함한 캐시 키를 생성해야 한다", () => {
			// Act
			// biome-ignore lint/complexity/useLiteralKeys: Testing private method
			const key = service["getKey"]("team-ranking", "period-1", "*");

			// Assert
			expect(key).toBe("conquest:team-ranking:period-1:*");
		});
	});

	describe("getTTL() - private", () => {
		it("각 TtlType별로 올바른 TTL을 반환해야 한다", () => {
			// Arrange & Act & Assert
			const testCases: [TtlType, number][] = [
				["ranking", 300],
				["team-ranking", 300],
				["teams-ranking", 300],
				["overall-ranking", 300],
				["my-rank", 60],
				["team-stats", 300],
				["zone-status", 60],
				["zone-detail", 60],
				["period-info", 86400],
			];

			testCases.forEach(([type, expectedTTL]) => {
				// biome-ignore lint/complexity/useLiteralKeys: Testing private method
				const ttl = service["getTTL"](type);
				expect(ttl).toBe(expectedTTL);
			});
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// Cache Invalidation Methods
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("invalidateRankings()", () => {
		it("특정 기간의 모든 랭킹 캐시를 무효화해야 한다", async () => {
			// Arrange
			cacheManager.del.mockResolvedValue(undefined);
			redisClient.scan.mockResolvedValue(["0", []] as any);

			// Act
			await service.invalidateRankings("period-1");

			// Assert
			// del 호출 2번 (overall-ranking, teams-ranking)
			expect(cacheManager.del).toHaveBeenCalledTimes(2);
			expect(cacheManager.del).toHaveBeenCalledWith(
				"conquest:overall-ranking:period-1",
			);
			expect(cacheManager.del).toHaveBeenCalledWith(
				"conquest:teams-ranking:period-1",
			);

			// SCAN 호출 3번 (team-ranking, my-rank, team-stats 패턴 삭제)
			expect(redisClient.scan).toHaveBeenCalledTimes(3);

			// 최종 로깅
			expect(logger.log).toHaveBeenCalledWith(
				"Invalidated all ranking caches for period: period-1",
			);
		});
	});

	describe("invalidateZoneStatus()", () => {
		it("특정 기간의 모든 구역 상태 캐시를 무효화해야 한다", async () => {
			// Arrange
			cacheManager.del.mockResolvedValue(undefined);
			redisClient.scan.mockResolvedValue(["0", []] as any);

			// Act
			await service.invalidateZoneStatus("period-1");

			// Assert
			// del 호출 1번 (zone-status)
			expect(cacheManager.del).toHaveBeenCalledWith(
				"conquest:zone-status:period-1",
			);

			// SCAN 호출 1번 (zone-detail 패턴 삭제)
			expect(redisClient.scan).toHaveBeenCalledTimes(1);

			// 최종 로깅
			expect(logger.log).toHaveBeenCalledWith(
				"Invalidated zone status caches for period: period-1",
			);
		});
	});

	describe("invalidateAllForPeriod()", () => {
		it("특정 기간의 모든 캐시를 무효화해야 한다 (랭킹 + 구역)", async () => {
			// Arrange
			cacheManager.del.mockResolvedValue(undefined);
			redisClient.scan.mockResolvedValue(["0", []] as any);

			// Spy on invalidate methods
			const invalidateRankingsSpy = jest
				.spyOn(service, "invalidateRankings")
				.mockResolvedValue(undefined);
			const invalidateZoneStatusSpy = jest
				.spyOn(service, "invalidateZoneStatus")
				.mockResolvedValue(undefined);

			// Act
			await service.invalidateAllForPeriod("period-1");

			// Assert
			expect(invalidateRankingsSpy).toHaveBeenCalledWith("period-1");
			expect(invalidateZoneStatusSpy).toHaveBeenCalledWith("period-1");
			expect(logger.log).toHaveBeenCalledWith(
				"Invalidated all caches for period: period-1",
			);

			// Cleanup spies
			invalidateRankingsSpy.mockRestore();
			invalidateZoneStatusSpy.mockRestore();
		});
	});
});

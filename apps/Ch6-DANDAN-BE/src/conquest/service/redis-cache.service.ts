import { REDIS_CLIENT } from "@config/redis.provider";
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import { Inject, Injectable, LoggerService } from "@nestjs/common";
import type { Cache } from "cache-manager";
import type Redis from "ioredis";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";

export type TtlType =
	| "ranking"
	| "team-ranking"
	| "teams-ranking"
	| "overall-ranking"
	| "my-rank"
	| "team-stats"
	| "zone-status"
	| "zone-detail"
	| "period-info";

/**
 * Redis 캐시 서비스
 * - 정복전 관련 데이터를 Redis에 캐싱
 * - 캐시 키 네이밍 규칙: conquest:{type}:{params}
 * - TTL 관리: 데이터 타입별로 다른 만료 시간 적용
 */
@Injectable()
export class RedisCacheService {
	constructor(
		@Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
		@Inject(REDIS_CLIENT) private readonly redisClient: Redis,
		@Inject(WINSTON_MODULE_NEST_PROVIDER)
		private readonly logger: LoggerService,
	) {}

	/**
	 * 캐시에서 데이터 조회
	 */
	async get<T>(type: TtlType, ...params: string[]): Promise<T | null> {
		try {
			const key = this.getKey(type, ...params);
			const cached = await this.cacheManager.get<T>(key);

			if (cached) {
				this.logger.debug(`Cache HIT: ${key}`);
				return cached;
			}

			this.logger.debug(`Cache MISS: ${key}`);
			return null;
		} catch (error) {
			this.logger.error(`Cache GET error: ${error.message}`, error.stack);
			return null;
		}
	}

	/**
	 * 캐시에 데이터 저장
	 */
	async set<T>(type: TtlType, data: T, ...params: string[]): Promise<void> {
		try {
			const key = this.getKey(type, ...params);
			const ttl = this.getTTL(type);

			await this.cacheManager.set(key, data, ttl * 1000); // ms 단위로 변환
			this.logger.debug(`Cache SET: ${key} (TTL: ${ttl}s)`);
		} catch (error) {
			this.logger.error(`Cache SET error: ${error.message}`, error.stack);
		}
	}

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// Generic Cache Operations
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	/**
	 * 캐시에서 데이터 삭제
	 */
	async del(type: TtlType, ...params: string[]): Promise<void> {
		try {
			const key = this.getKey(type, ...params);
			await this.cacheManager.del(key);
			this.logger.debug(`Cache DEL: ${key}`);
		} catch (error) {
			this.logger.error(`Cache DEL error: ${error.message}`, error.stack);
		}
	}

	/**
	 * 패턴과 일치하는 모든 캐시 삭제
	 * @example deletePattern('ranking', periodId) → conquest:ranking:periodId:*
	 *
	 * Redis SCAN을 사용하여 패턴과 일치하는 모든 키를 안전하게 삭제합니다.
	 * - SCAN은 cursor 기반이므로 메모리 안전함 (KEYS 명령어는 blocking)
	 * - COUNT 100: 한 번에 최대 100개 키 스캔
	 * - cursor가 0으로 돌아올 때까지 반복
	 */
	async deletePattern(type: TtlType, ...params: string[]): Promise<void> {
		try {
			const pattern = this.getKey(type, ...params, "*");
			this.logger.debug(`Cache DELETE pattern: ${pattern}`);

			let cursor = "0";
			let totalDeleted = 0;

			do {
				// SCAN으로 패턴에 맞는 키 탐색 (cursor 기반, non-blocking)
				const [nextCursor, keys] = await this.redisClient.scan(
					cursor,
					"MATCH",
					pattern,
					"COUNT",
					100,
				);

				// 키가 있으면 삭제
				if (keys.length > 0) {
					await this.redisClient.del(...keys);
					totalDeleted += keys.length;
					this.logger.debug(
						`Deleted ${keys.length} keys matching pattern: ${pattern}`,
					);
				}

				cursor = nextCursor;
			} while (cursor !== "0");

			this.logger.log(
				`Completed pattern deletion: ${pattern} (${totalDeleted} keys deleted)`,
			);
		} catch (error) {
			this.logger.error(
				`Cache DELETE pattern error: ${error.message}`,
				error.stack,
			);
		}
	}

	/**
	 * 팀 랭킹 캐시 조회
	 */
	async getTeamRanking<T>(periodId: string, teamId: string): Promise<T | null> {
		return await this.get<T>("team-ranking", periodId, teamId);
	}

	/**
	 * 팀 랭킹 캐시 저장
	 */
	async setTeamRanking<T>(
		periodId: string,
		teamId: string,
		data: T,
	): Promise<void> {
		await this.set("team-ranking", data, periodId, teamId);
	}

	/**
	 * 팀 간 랭킹 캐시 조회 (점령 구역 수 기준)
	 */
	async getTeamsRanking<T>(periodId: string): Promise<T | null> {
		return await this.get<T>("teams-ranking", periodId);
	}

	/**
	 * 팀 간 랭킹 캐시 저장
	 */
	async setTeamsRanking<T>(periodId: string, data: T): Promise<void> {
		await this.set("teams-ranking", data, periodId);
	}

	/**
	 * 팀 간 랭킹 캐시 무효화
	 */
	async invalidateTeamsRanking(periodId: string): Promise<void> {
		await this.del("teams-ranking", periodId);
		this.logger.debug(
			`Invalidated teams ranking cache for period: ${periodId}`,
		);
	}

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// Domain-Specific Cache Operations
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	/**
	 * 전체 랭킹 캐시 조회
	 */
	async getOverallRanking<T>(periodId: string): Promise<T | null> {
		return await this.get<T>("overall-ranking", periodId);
	}

	/**
	 * 전체 랭킹 캐시 저장
	 */
	async setOverallRanking<T>(periodId: string, data: T): Promise<void> {
		await this.set("overall-ranking", data, periodId);
	}

	/**
	 * 내 순위 캐시 조회
	 */
	async getMyRank<T>(periodId: string, userId: string): Promise<T | null> {
		return await this.get<T>("my-rank", periodId, userId);
	}

	/**
	 * 내 순위 캐시 저장
	 */
	async setMyRank<T>(periodId: string, userId: string, data: T): Promise<void> {
		await this.set("my-rank", data, periodId, userId);
	}

	/**
	 * 팀 통계 캐시 조회
	 */
	async getTeamStats<T>(periodId: string, teamId: string): Promise<T | null> {
		return await this.get<T>("team-stats", periodId, teamId);
	}

	/**
	 * 팀 통계 캐시 저장
	 */
	async setTeamStats<T>(
		periodId: string,
		teamId: string,
		data: T,
	): Promise<void> {
		await this.set("team-stats", data, periodId, teamId);
	}

	/**
	 * 구역 상태 캐시 조회
	 */
	async getZoneStatus<T>(periodId: string): Promise<T | null> {
		return await this.get<T>("zone-status", periodId);
	}

	/**
	 * 구역 상태 캐시 저장
	 */
	async setZoneStatus<T>(periodId: string, data: T): Promise<void> {
		await this.set("zone-status", data, periodId);
	}

	/**
	 * 구역 상세 상태 캐시 조회
	 */
	async getZoneDetail<T>(periodId: string, zoneId: number): Promise<T | null> {
		return await this.get<T>("zone-detail", periodId, String(zoneId));
	}

	/**
	 * 구역 상세 상태 캐시 저장
	 */
	async setZoneDetail<T>(
		periodId: string,
		zoneId: number,
		data: T,
	): Promise<void> {
		await this.set("zone-detail", data, periodId, String(zoneId));
	}

	/**
	 * 특정 기간의 모든 랭킹 캐시 무효화
	 */
	async invalidateRankings(periodId: string): Promise<void> {
		await Promise.all([
			this.del("overall-ranking", periodId),
			this.del("teams-ranking", periodId),
			this.deletePattern("team-ranking", periodId),
			this.deletePattern("my-rank", periodId),
			this.deletePattern("team-stats", periodId),
		]);
		this.logger.log(`Invalidated all ranking caches for period: ${periodId}`);
	}

	/**
	 * 특정 기간의 모든 구역 상태 캐시 무효화
	 */
	async invalidateZoneStatus(periodId: string): Promise<void> {
		await Promise.all([
			this.del("zone-status", periodId),
			this.deletePattern("zone-detail", periodId),
		]);
		this.logger.log(`Invalidated zone status caches for period: ${periodId}`);
	}

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// Cache Invalidation
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	/**
	 * 특정 사용자의 순위 캐시 무효화
	 */
	async invalidateUserRank(periodId: string, userId: string): Promise<void> {
		await this.del("my-rank", periodId, userId);
		this.logger.debug(`Invalidated rank cache for user: ${userId}`);
	}

	/**
	 * 특정 팀의 캐시 무효화 (랭킹 + 통계)
	 */
	async invalidateTeamCache(periodId: string, teamId: string): Promise<void> {
		await Promise.all([
			this.del("team-ranking", periodId, teamId),
			this.del("team-stats", periodId, teamId),
		]);
		this.logger.debug(`Invalidated team cache for team: ${teamId}`);
	}

	/**
	 * 특정 기간의 모든 캐시 무효화
	 */
	async invalidateAllForPeriod(periodId: string): Promise<void> {
		await Promise.all([
			this.invalidateRankings(periodId),
			this.invalidateZoneStatus(periodId),
		]);
		this.logger.log(`Invalidated all caches for period: ${periodId}`);
	}

	/**
	 * 캐시 키 생성
	 */
	private getKey(type: TtlType, ...params: string[]): string {
		return `conquest:${type}:${params.join(":")}`;
	}

	/**
	 * 캐시 타입별 TTL 반환 (초 단위)
	 */
	private getTTL(type: TtlType): number {
		const ttlMap: Record<TtlType, number> = {
			ranking: 300, // 5분
			"team-ranking": 300, // 5분
			"teams-ranking": 300, // 5분
			"overall-ranking": 300, // 5분
			"my-rank": 60, // 1분
			"team-stats": 300, // 5분
			"zone-status": 60, // 1분
			"zone-detail": 60, // 1분
			"period-info": 86400, // 24시간
		};
		return ttlMap[type] || 300; // 기본 5분
	}
}

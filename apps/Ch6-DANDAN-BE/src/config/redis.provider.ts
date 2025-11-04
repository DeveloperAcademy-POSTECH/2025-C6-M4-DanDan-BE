import { ConfigService } from "@nestjs/config";
import Redis from "ioredis";
import type { RedisConfigType } from "./redis.config";
import { REDIS_CONFIG_KEY } from "./redis.config";

/**
 * Redis Client Provider Token
 * - ioredis 클라이언트를 DI 시스템에 주입하기 위한 토큰
 */
export const REDIS_CLIENT = Symbol("REDIS_CLIENT");

/**
 * Redis Client Provider
 * - ioredis 클라이언트 인스턴스 생성 및 제공
 * - CACHE_MANAGER와 별도로 Redis 명령어 직접 접근용
 */
export const redisClientProvider = {
	provide: REDIS_CLIENT,
	useFactory: (configService: ConfigService) => {
		const redisConfig = configService.get<RedisConfigType>(REDIS_CONFIG_KEY);

		if (!redisConfig) {
			throw new Error("Redis configuration not found");
		}

		// ioredis 클라이언트 생성
		const redisClient = new Redis({
			host: redisConfig.host,
			port: redisConfig.port,
			password: redisConfig.password || undefined,
			db: redisConfig.database || 0,
			retryStrategy: (times: number) => {
				// 최대 3초까지 재시도 간격 증가
				return Math.min(times * 50, 3000);
			},
			maxRetriesPerRequest: 3,
			enableReadyCheck: true,
			// 연결 타임아웃 설정
			connectTimeout: 10000,
			// Keep-alive 설정
			keepAlive: 30000,
		});

		// 연결 성공 로그
		redisClient.on("connect", () => {
			console.log("[Redis] Connected successfully");
		});

		// 에러 핸들링
		redisClient.on("error", (error) => {
			console.error("[Redis] Connection error:", error.message);
		});

		return redisClient;
	},
	inject: [ConfigService],
};

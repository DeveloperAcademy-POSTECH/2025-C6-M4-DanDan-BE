import { MetricsService } from "@common/service/metrics.service";
import appCfg from "@config/app.config";
import {
	HealthCheckResponse,
	ServiceStatus,
} from "@health/dto/health-check-response.dto";
import { CACHE_MANAGER, Cache } from "@nestjs/cache-manager";
import { Inject, Injectable, LoggerService } from "@nestjs/common";
import { ConfigType } from "@nestjs/config";
import {
	HealthIndicatorResult,
	MemoryHealthIndicator,
	TypeOrmHealthIndicator,
} from "@nestjs/terminus";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { DataSource } from "typeorm";
import { StorageTestService } from "@/storage/service/storage-test.service";

@Injectable()
export class HealthService {
	private readonly startTime = Date.now();

	constructor(
		@Inject(appCfg.KEY)
		private readonly appConfig: ConfigType<typeof appCfg>,
		private readonly dataSource: DataSource,
		@Inject(CACHE_MANAGER)
		private readonly cacheManager: Cache,
		private readonly metricsService: MetricsService,
		private readonly db: TypeOrmHealthIndicator,
		private readonly memory: MemoryHealthIndicator,
		private readonly storageTestService: StorageTestService,
		@Inject(WINSTON_MODULE_NEST_PROVIDER)
		private readonly logger: LoggerService,
	) {}

	getUptime() {
		const uptime = Date.now() - this.startTime;
		return `${Math.floor(uptime / 1000)}s`;
	}

	async getBasicHealth(): Promise<HealthCheckResponse> {
		const uptime = this.getUptime();

		return {
			status: "ok",
			timestamp: new Date().toISOString(),
			uptime: uptime,
			version: "1.0.0",
			environment: this.appConfig.nodeEnv,
			services: {
				app: {
					status: "healthy",
					responseTime: uptime,
				},
			},
		};
	}

	async getDetailedHealth(): Promise<HealthCheckResponse> {
		const services: Record<string, ServiceStatus> = {
			app: {
				status: "healthy",
				responseTime: this.getUptime(),
			},
		};

		// check database connection
		try {
			const dbStartTime = Date.now();
			await this.dataSource.query("SELECT 1");
			const dbResponseTime = Date.now() - dbStartTime;

			services.database = {
				status: "healthy",
				responseTime: `${dbResponseTime}ms`,
				details: {
					type: "PostgreSQL",
					connected: this.dataSource.isInitialized,
				},
			};
		} catch (error) {
			this.logger.error("Database health check failed:", error);
			services.database = {
				status: "unhealthy",
				responseTime: "timeout",
				error: error.message,
			};
		}

		// check cache connection
		try {
			const cacheStartTime = Date.now();
			const testKey = "health-check-test";
			const testValue = "test-value";

			await this.cacheManager.set(testKey, testValue);
			const retrievedValue = await this.cacheManager.get(testKey);
			await this.cacheManager.del(testKey);

			const cacheResponseTime = Date.now() - cacheStartTime;
			const isRetrievedValueSame = retrievedValue === testValue;
			services.cache = {
				status: isRetrievedValueSame ? "healthy" : "unhealthy",
				responseTime: `${cacheResponseTime}ms`,
				details: {
					type: "Redis",
					connected: isRetrievedValueSame,
				},
			};
		} catch (error) {
			this.logger.error("Cache health check failed:", error);
			services.cache = {
				status: "unhealthy",
				responseTime: "timeout",
				error: error.message,
			};
		}

		// check memory usage service
		const memoryUsage = process.memoryUsage();
		services.memory = {
			status: memoryUsage.heapUsed < 500 * 1024 * 1024 ? "healthy" : "warning", // 500MB 기준
			responseTime: "< 1ms",
			details: {
				heapUsed: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)}MB`,
				heapTotal: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)}MB`,
				external: `${Math.round(memoryUsage.external / 1024 / 1024)}MB`,
				rss: `${Math.round(memoryUsage.rss / 1024 / 1024)}MB`,
			},
		};

		// API 성능 메트릭 확인
		const requestStats = this.metricsService.getRequestStats(60); // 최근 1시간
		services.api = {
			status:
				requestStats.errorRate < 5 && requestStats.averageResponseTime < 1000
					? "healthy"
					: "warning",
			responseTime: `${requestStats.averageResponseTime}ms`,
			details: {
				totalRequests: requestStats.totalRequests,
				requestsPerMinute: requestStats.requestsPerMinute,
				errorRate: `${requestStats.errorRate}%`,
				slowRequests: requestStats.slowRequests,
			},
		};

		// 스토리지(SeaweedFS) 연결 확인
		try {
			const storageStartTime = Date.now();
			const storageResult = await this.storageTestService.testRoundTrip();
			const storageResponseTime = Date.now() - storageStartTime;

			services.storage = {
				status: storageResult.success ? "healthy" : "unhealthy",
				responseTime: `${storageResponseTime}ms`,
				details: {
					type: "SeaweedFS",
					bucket: storageResult.bucket,
					endpoint: storageResult.endpoint,
					connected: storageResult.success,
				},
			};

			if (!storageResult.success && storageResult.error) {
				services.storage.error = storageResult.error;
			}
		} catch (error) {
			this.logger.error("Storage health check failed:", error);
			services.storage = {
				status: "unhealthy",
				responseTime: "timeout",
				error: error.message,
			};
		}

		// 전체 헬스 체크 응답 반환
		const allHealthy = Object.values(services).every(
			(service) => service.status === "healthy",
		);
		const hasWarning = Object.values(services).every(
			(service) => service.status === "warning",
		);

		let overallStatus: "ok" | "warning" | "error" = "ok";
		if (!allHealthy) {
			overallStatus =
				hasWarning &&
				!Object.values(services).some((s) => s.status === "unhealthy")
					? "warning"
					: "error";
		}

		return {
			status: overallStatus,
			timestamp: new Date().toISOString(),
			uptime: this.getUptime(),
			version: "1.0.0",
			environment: this.appConfig.nodeEnv,
			services,
		};
	}

	async isReady(): Promise<boolean> {
		try {
			// 데이터베이스 연결 확인
			if (!this.dataSource.isInitialized) {
				this.logger.warn("Database is not initialized");
				return false;
			}

			// 간단한 쿼리로 데이터베이스 응답성 확인
			await this.dataSource.query("SELECT 1");

			// 캐시 연결 확인
			await this.cacheManager.set("health-check", "ok", 1000);
			const result = await this.cacheManager.get("health-check");
			await this.cacheManager.del("health-check");

			return result === "ok";
		} catch (error) {
			this.logger.error("Database health check failed:", error);
			return false;
		}
	}

	getSystemMetrics() {
		const memoryUsage = process.memoryUsage();
		const cpuUsage = process.cpuUsage();
		const uptime = process.uptime();

		return {
			memory: {
				heapUsed: memoryUsage.heapUsed,
				heapTotal: memoryUsage.heapTotal,
				external: memoryUsage.external,
				rss: memoryUsage.rss,
			},
			cpu: {
				user: cpuUsage.user,
				system: cpuUsage.system,
			},
			uptime,
			pid: process.pid,
			version: process.version,
			platform: process.platform,
		};
	}

	getMetrics() {
		const systemStatus = this.metricsService.getCurrentSystemStatus();
		const requestStats = this.metricsService.getRequestStats(60); // 최근 1시간
		const recentRequests = this.metricsService.getRequestMetrics(50); // 최근 50개 요청

		return {
			timestamp: new Date().toISOString(),
			system: systemStatus,
			requests: {
				stats: requestStats,
				recent: recentRequests.map((req) => ({
					method: req.method,
					path: req.path,
					statusCode: req.statusCode,
					duration: req.duration,
					timestamp: req.timestamp,
				})),
			},
		};
	}

	// Terminus용 헬퍼 메서드들
	async checkDatabaseHealth(): Promise<HealthIndicatorResult> {
		try {
			return await this.db.pingCheck("database", { timeout: 3000 });
		} catch (error) {
			this.logger.error("Database health check failed:", error);
			throw error;
		}
	}

	async checkMemoryHealth(): Promise<HealthIndicatorResult> {
		try {
			// 힙 메모리 500MB 제한
			return await this.memory.checkHeap("memory_heap", 500 * 1024 * 1024);
		} catch (error) {
			this.logger.error("Memory health check failed:", error);
			throw error;
		}
	}

	async checkRedisHealth(): Promise<HealthIndicatorResult> {
		try {
			const startTime = Date.now();
			const testKey = "health-check-terminus";
			const testValue = "test";

			// 2초 타임아웃으로 Redis 연결 테스트
			const timeoutPromise = new Promise((_, reject) => {
				setTimeout(() => reject(new Error("Redis timeout")), 2000);
			});

			const healthCheckPromise = (async () => {
				await this.cacheManager.set(testKey, testValue, 1000);
				const result = await this.cacheManager.get(testKey);
				await this.cacheManager.del(testKey);

				if (result !== testValue) {
					throw new Error("Redis value mismatch");
				}

				const responseTime = Date.now() - startTime;
				return {
					redis: {
						status: "up",
						responseTime: `${responseTime}ms`,
					},
				};
			})();

			return (await Promise.race([
				healthCheckPromise,
				timeoutPromise,
			])) as HealthIndicatorResult;
		} catch (error) {
			this.logger.error("Redis health check failed:", error);
			throw error;
		}
	}
}

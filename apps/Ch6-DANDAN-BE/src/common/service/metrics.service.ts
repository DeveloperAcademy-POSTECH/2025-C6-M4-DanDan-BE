import { Inject, Injectable, Logger } from "@nestjs/common";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";

interface RequestMetric {
	method: string;
	path: string;
	statusCode: number;
	duration: number;
	timestamp: Date;
	userAgent?: string;
	ip?: string;
}

interface SystemMetric {
	memoryUsage: NodeJS.MemoryUsage;
	cpuUsage: NodeJS.CpuUsage;
	timestamp: Date;
}

@Injectable()
export class MetricsService {
	private readonly requestMetrics: RequestMetric[] = [];
	private readonly systemMetrics: SystemMetric[] = [];
	private readonly maxMetricsCount = 1000; // 메모리 사용량 제한

	constructor(
		@Inject(WINSTON_MODULE_NEST_PROVIDER)
		private readonly logger: Logger,
	) {
		// 시스템 메트릭을 주기적으로 수집 (5분마다)
		setInterval(
			() => {
				this.collectSystemMetrics();
			},
			5 * 60 * 1000,
		);

		// 메트릭 정리 작업 (1시간마다)
		setInterval(
			() => {
				this.cleanupOldMetrics();
			},
			60 * 60 * 1000,
		);
	}

	recordRequest(metric: RequestMetric): void {
		this.requestMetrics.push(metric);

		// 메트릭 수가 제한을 초과하면 오래된 것부터 제거
		if (this.requestMetrics.length > this.maxMetricsCount) {
			this.requestMetrics.splice(
				0,
				this.requestMetrics.length - this.maxMetricsCount,
			);
		}

		// 느린 요청 경고 (5초 이상)
		if (metric.duration > 5000) {
			this.logger.warn(
				`느린 요청 감지: ${metric.method} ${metric.path} - ${metric.duration}ms`,
			);
		}

		// 에러 응답 로깅
		if (metric.statusCode >= 400) {
			this.logger.warn(
				`에러 응답: ${metric.method} ${metric.path} - ${metric.statusCode}`,
			);
		}
	}

	private collectSystemMetrics(): void {
		const systemMetric: SystemMetric = {
			memoryUsage: process.memoryUsage(),
			cpuUsage: process.cpuUsage(),
			timestamp: new Date(),
		};

		this.systemMetrics.push(systemMetric);

		// 메트릭 수가 제한을 초과하면 오래된 것부터 제거
		if (this.systemMetrics.length > this.maxMetricsCount) {
			this.systemMetrics.splice(
				0,
				this.systemMetrics.length - this.maxMetricsCount,
			);
		}

		// 메모리 사용량 경고 (500MB 이상)
		const memoryUsageMB = systemMetric.memoryUsage.heapUsed / 1024 / 1024;
		if (memoryUsageMB > 500) {
			this.logger.warn(`높은 메모리 사용량: ${memoryUsageMB.toFixed(2)}MB`);
		}
	}

	private cleanupOldMetrics(): void {
		const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

		// 1시간 이전의 요청 메트릭 제거
		const requestsBefore = this.requestMetrics.length;
		this.requestMetrics.splice(
			0,
			this.requestMetrics.findIndex((m) => m.timestamp > oneHourAgo),
		);

		// 1시간 이전의 시스템 메트릭 제거
		const systemBefore = this.systemMetrics.length;
		this.systemMetrics.splice(
			0,
			this.systemMetrics.findIndex((m) => m.timestamp > oneHourAgo),
		);

		const requestsRemoved = requestsBefore - this.requestMetrics.length;
		const systemRemoved = systemBefore - this.systemMetrics.length;

		if (requestsRemoved > 0 || systemRemoved > 0) {
			this.logger.debug(
				`메트릭 정리 완료: 요청 ${requestsRemoved}개, 시스템 ${systemRemoved}개 제거`,
			);
		}
	}

	getRequestMetrics(limit = 100): RequestMetric[] {
		return this.requestMetrics.slice(-limit);
	}

	getSystemMetrics(limit = 100): SystemMetric[] {
		return this.systemMetrics.slice(-limit);
	}

	getRequestStats(timeWindowMinutes = 60): {
		totalRequests: number;
		averageResponseTime: number;
		errorRate: number;
		requestsPerMinute: number;
		slowRequests: number;
	} {
		const timeWindow = new Date(Date.now() - timeWindowMinutes * 60 * 1000);
		const recentRequests = this.requestMetrics.filter(
			(m) => m.timestamp > timeWindow,
		);

		if (recentRequests.length === 0) {
			return {
				totalRequests: 0,
				averageResponseTime: 0,
				errorRate: 0,
				requestsPerMinute: 0,
				slowRequests: 0,
			};
		}

		const totalRequests = recentRequests.length;
		const averageResponseTime =
			recentRequests.reduce((sum, m) => sum + m.duration, 0) / totalRequests;
		const errorRequests = recentRequests.filter(
			(m) => m.statusCode >= 400,
		).length;
		const errorRate = (errorRequests / totalRequests) * 100;
		const requestsPerMinute = totalRequests / timeWindowMinutes;
		const slowRequests = recentRequests.filter((m) => m.duration > 1000).length;

		return {
			totalRequests,
			averageResponseTime: Math.round(averageResponseTime),
			errorRate: Math.round(errorRate * 100) / 100,
			requestsPerMinute: Math.round(requestsPerMinute * 100) / 100,
			slowRequests,
		};
	}

	getCurrentSystemStatus(): {
		memory: {
			heapUsed: string;
			heapTotal: string;
			external: string;
			rss: string;
		};
		uptime: string;
		loadAverage: number[];
		pid: number;
	} {
		const memoryUsage = process.memoryUsage();

		return {
			memory: {
				heapUsed: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)}MB`,
				heapTotal: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)}MB`,
				external: `${Math.round(memoryUsage.external / 1024 / 1024)}MB`,
				rss: `${Math.round(memoryUsage.rss / 1024 / 1024)}MB`,
			},
			uptime: `${Math.floor(process.uptime())}s`,
			loadAverage:
				process.platform === "linux" ? require("node:os").loadavg() : [0, 0, 0],
			pid: process.pid,
		};
	}
}

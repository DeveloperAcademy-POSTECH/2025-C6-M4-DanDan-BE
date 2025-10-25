import { APP_CONFIG_KEY } from "@config/app.config";
import { Inject, Injectable, Logger, NestMiddleware } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";

interface RateLimitInfo {
	count: number;
	resetTime: number;
}

/**
 * 커스텀 Rate Limiting 미들웨어
 * - IP별 요청 수 제한
 * - 시간 윈도우 기반 제한
 * - 다양한 엔드포인트별 다른 제한 적용
 */
@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
	private readonly rateLimitStore = new Map<string, RateLimitInfo>();
	private readonly maxRequests: number;
	private readonly windowMs: number;

	constructor(
		private configService: ConfigService,
		@Inject(WINSTON_MODULE_NEST_PROVIDER)
		private readonly logger: Logger,
	) {
		const appConfig = this.configService.get(APP_CONFIG_KEY);
		this.maxRequests = appConfig.rateLimitMax || 100;
		this.windowMs = 60 * 1000; // 1분

		// 주기적으로 만료된 항목 정리
		setInterval(() => {
			this.cleanupExpiredEntries();
		}, this.windowMs);
	}

	use(req: any, res: any, next: () => void) {
		const clientId = this.getClientId(req);
		const now = Date.now();

		// 특정 엔드포인트에 대한 더 엄격한 제한
		const strictLimitPaths = ["/auth/social-login", "/groups", "/prayers"];
		const isStrictPath = strictLimitPaths.some((path) =>
			req.path.includes(path),
		);
		const currentMaxRequests = isStrictPath
			? Math.floor(this.maxRequests / 2)
			: this.maxRequests;

		let rateLimitInfo = this.rateLimitStore.get(clientId);

		if (!rateLimitInfo || now > rateLimitInfo.resetTime) {
			// 새로운 윈도우 시작
			rateLimitInfo = {
				count: 1,
				resetTime: now + this.windowMs,
			};
		} else {
			// 기존 윈도우 내에서 카운트 증가
			rateLimitInfo.count++;
		}

		this.rateLimitStore.set(clientId, rateLimitInfo);

		// 응답 헤더에 Rate Limit 정보 추가
		res.setHeader("X-RateLimit-Limit", currentMaxRequests);
		res.setHeader(
			"X-RateLimit-Remaining",
			Math.max(0, currentMaxRequests - rateLimitInfo.count),
		);
		res.setHeader(
			"X-RateLimit-Reset",
			Math.ceil(rateLimitInfo.resetTime / 1000),
		);

		if (rateLimitInfo.count > currentMaxRequests) {
			this.logger.warn(
				`Rate limit 초과: ${clientId} - ${rateLimitInfo.count}/${currentMaxRequests} requests`,
			);

			return res.status(429).json({
				statusCode: 429,
				message: "너무 많은 요청입니다. 잠시 후 다시 시도해주세요.",
				error: "Too Many Requests",
				timestamp: new Date().toISOString(),
				path: req.url,
				retryAfter: Math.ceil((rateLimitInfo.resetTime - now) / 1000),
			});
		}

		next();
	}

	private getClientId(req: any): string {
		// IP 주소를 기반으로 클라이언트 식별
		// 프록시 환경을 고려하여 실제 IP 추출
		const forwarded = req.headers["x-forwarded-for"] as string;
		const realIp = req.headers["x-real-ip"] as string;
		return (
			forwarded?.split(",")[0] ||
			realIp ||
			req.connection.remoteAddress ||
			req.ip
		);
	}

	private cleanupExpiredEntries(): void {
		const now = Date.now();
		let cleanedCount = 0;

		for (const [clientId, rateLimitInfo] of this.rateLimitStore.entries()) {
			if (now > rateLimitInfo.resetTime) {
				this.rateLimitStore.delete(clientId);
				cleanedCount++;
			}
		}

		if (cleanedCount > 0) {
			this.logger.debug(`Rate limit 저장소 정리: ${cleanedCount}개 항목 제거`);
		}
	}
}

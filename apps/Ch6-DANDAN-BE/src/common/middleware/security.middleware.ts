import { Inject, Injectable, Logger, NestMiddleware } from "@nestjs/common";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";

/**
 * 보안 미들웨어
 * - 의심스러운 요청 패턴 감지
 * - 보안 헤더 추가 검증
 * - 요청 로깅
 */
@Injectable()
export class SecurityMiddleware implements NestMiddleware {
	constructor(
		@Inject(WINSTON_MODULE_NEST_PROVIDER)
		private readonly logger: Logger,
	) {}

	use(req: any, res: any, next: () => void) {
		// 의심스러운 User-Agent 차단
		const userAgent = req.headers["user-agent"] || "";
		const suspiciousPatterns = [
			/bot/i,
			/crawler/i,
			/spider/i,
			/scraper/i,
			/curl/i,
			/wget/i,
		];

		// 허용된 봇들 (예: 모니터링 도구)
		const allowedBots = [/googlebot/i, /bingbot/i, /uptimerobot/i, /wget/i];

		const isSuspicious = suspiciousPatterns.some((pattern) =>
			pattern.test(userAgent),
		);
		const isAllowed = allowedBots.some((pattern) => pattern.test(userAgent));

		if (isSuspicious && !isAllowed) {
			this.logger.warn(
				`의심스러운 User-Agent 감지: ${userAgent} from ${req.ip}`,
			);
			// 완전히 차단하지 않고 경고만 로깅 (필요시 차단 가능)
		}

		// SQL Injection 패턴 감지
		const sqlInjectionPatterns = [
			/(%27)|(')|(--)|(%23)|(#)/i,
			/((%3D)|(=))[^\n]*((%27)|(')|(--)|(%3B)|(;))/i,
			/\w*((%27)|('))((%6F)|o|(%4F))((%72)|r|(%52))/i,
			/((%27)|('))union/i,
		];

		const checkSqlInjection = (value: string) => {
			return sqlInjectionPatterns.some((pattern) => pattern.test(value));
		};

		// URL 파라미터 검사
		const queryString = req.url.split("?")[1];
		if (queryString && checkSqlInjection(queryString)) {
			this.logger.error(`SQL Injection 시도 감지: ${req.url} from ${req.ip}`);
			return res.status(400).json({
				statusCode: 400,
				message: "잘못된 요청입니다.",
				error: "Bad Request",
				timestamp: new Date().toISOString(),
				path: req.url,
			});
		}

		// 요청 본문 검사 (문자열인 경우)
		if (req.body && typeof req.body === "object") {
			const bodyString = JSON.stringify(req.body);
			if (checkSqlInjection(bodyString)) {
				this.logger.error(
					`SQL Injection 시도 감지 (Body): ${req.url} from ${req.ip}`,
				);
				return res.status(400).json({
					statusCode: 400,
					message: "잘못된 요청입니다.",
					error: "Bad Request",
					timestamp: new Date().toISOString(),
					path: req.url,
				});
			}
		}

		// 추가 보안 헤더 설정
		res.setHeader("X-Content-Type-Options", "nosniff");
		res.setHeader("X-Frame-Options", "DENY");
		res.setHeader("X-XSS-Protection", "1; mode=block");
		res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
		res.setHeader(
			"Permissions-Policy",
			"geolocation=(), microphone=(), camera=()",
		);

		// Docker healthcheck 로그 필터링 (로그 노이즈 방지)
		if (!req.url.includes("/health/docker")) {
			// 요청 정보 로깅 (민감한 정보 제외)
			this.logger.log(`${req.method} ${req.url} - ${req.ip} - ${userAgent}`);
		}

		next();
	}
}

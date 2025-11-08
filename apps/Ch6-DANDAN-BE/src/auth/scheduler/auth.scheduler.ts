import { Inject, Injectable, LoggerService } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { RefreshTokenRepository } from "../repository/refresh-token.repository";

/**
 * 인증 스케줄러
 * - 만료된 Refresh Token 정리
 */
@Injectable()
export class AuthScheduler {
	constructor(
		@Inject(WINSTON_MODULE_NEST_PROVIDER)
		private readonly logger: LoggerService,
		private readonly refreshTokenRepository: RefreshTokenRepository,
	) {}

	/**
	 * 매일 자정 01분 - 만료된 Refresh Token 정리
	 * - expiresAt < 현재 시간인 토큰 삭제
	 * - DB 용량 관리 및 성능 최적화
	 */
	@Cron("1 0 * * *", {
		name: "cleanup-expired-tokens",
		timeZone: "Asia/Seoul",
	})
	async handleExpiredTokenCleanup() {
		this.logger.log("=== Expired Token Cleanup Started ===");
		try {
			await this.refreshTokenRepository.deleteExpired();

			this.logger.log("Expired tokens cleaned up successfully");
		} catch (error) {
			this.logger.error(
				`Expired token cleanup failed: ${error.message}`,
				error.stack,
			);
		}
	}
}

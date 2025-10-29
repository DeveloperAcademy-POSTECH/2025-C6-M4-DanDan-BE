import { randomUUID } from "node:crypto";
import { RefreshTokenRepository } from "@auth/repository";
import { signAccessToken, signRefreshToken } from "@auth/util/jwt.util";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import type { User } from "@user/entity/user.entity";
import { UserRepository } from "@user/repository";
import * as bcrypt from "bcrypt";
import {
	JWT_REFRESH_CONFIG_KEY,
	JWT_REFRESH_PAYLOAD_TYPE,
	type JwtRefreshConfigType,
} from "@/config/jwt.config";

/**
 * Auth Service
 * - 게스트 인증 시스템의 핵심 비즈니스 로직
 * - Repository Pattern으로 TypeORM 의존성 분리
 * - JWT 기반 Access/Refresh Token 발급 및 갱신
 * - Refresh Token Rotation 구현
 */
@Injectable()
export class AuthService {
	constructor(
		private readonly userRepo: UserRepository,
		private readonly refreshTokenRepo: RefreshTokenRepository,
		private readonly jwt: JwtService,
		private readonly config: ConfigService,
	) {}

	private get jwtRefresh(): JwtRefreshConfigType {
		return this.config.get<JwtRefreshConfigType>(JWT_REFRESH_CONFIG_KEY);
	}

	async registerGuest(input: {
		name: string;
		profileUrl?: string | null;
		platform?: string;
	}) {
		// UserRepository를 통한 User 생성
		console.debug("Registering guest");
		const user = await this.userRepo.create({
			name: input.name,
			profileUrl: input.profileUrl ?? null,
			isGuest: true,
		});
		console.debug(
			"**End** Registering guest - register user: ",
			JSON.stringify(user),
		);

		// 토큰 발급
		const { accessToken, refreshToken, jti, exp } =
			await this.issueTokens(user);
		console.debug(
			"issueTokens - user: ",
			JSON.stringify({ accessToken, refreshToken, jti, exp }),
		);

		console.debug("**start** refreshTokenRepo.create");
		// RefreshTokenRepository를 통한 RefreshToken 저장
		await this.refreshTokenRepo.create({
			jti,
			hash: await this.hashToken(refreshToken),
			user,
			expiresAt: exp,
		});
		console.debug("**end** refreshTokenRepo.create");

		return { user, accessToken, refreshToken };
	}

	async refresh(refreshToken: string) {
		// 1) 리프레시 JWT 검증
		let payload: any;
		try {
			payload = await this.jwt.verifyAsync(refreshToken, {
				secret: this.jwtRefresh.secret,
				audience: this.jwtRefresh.audience,
				issuer: this.jwtRefresh.issuer,
			});
		} catch {
			throw new UnauthorizedException("리프레시 토큰이 유효하지 않습니다.");
		}

		if (
			payload.typ !== JWT_REFRESH_PAYLOAD_TYPE ||
			!payload.jti ||
			!payload.sub
		) {
			throw new UnauthorizedException(
				"리프레시 토큰 클레임이 올바르지 않습니다.",
			);
		}

		// 2) 토큰 레코드 조회 및 검증
		const tokenRow = await this.refreshTokenRepo.findByJti(payload.jti);
		if (!tokenRow || tokenRow.revoked) {
			throw new UnauthorizedException(
				"리프레시 토큰이 폐기되었거나 존재하지 않습니다.",
			);
		}
		if (tokenRow.expiresAt.getTime() < Date.now()) {
			await this.refreshTokenRepo.revoke(tokenRow);
			throw new UnauthorizedException("리프레시 토큰이 만료되었습니다.");
		}

		// 3) 해시 일치 확인
		const ok = await bcrypt.compare(
			refreshToken + this.jwtRefresh.pepper,
			tokenRow.hash,
		);
		if (!ok) {
			await this.refreshTokenRepo.revoke(tokenRow);
			throw new UnauthorizedException("리프레시 토큰이 일치하지 않습니다.");
		}

		// 4) 회전: 기존 토큰 폐기, 새 토큰 발급 및 저장
		await this.refreshTokenRepo.revoke(tokenRow);

		const user = tokenRow.user;
		const {
			accessToken,
			refreshToken: newRt,
			jti: newJti,
			exp,
		} = await this.issueTokens(user);

		// 새 RefreshToken 저장
		await this.refreshTokenRepo.create({
			jti: newJti,
			hash: await this.hashToken(newRt),
			user,
			expiresAt: exp,
		});

		return { accessToken, refreshToken: newRt };
	}

	private async issueTokens(user: User) {
		const jti = randomUUID();
		const accessToken = await signAccessToken({
			jwt: this.jwt,
			config: this.config,
			payload: {
				sub: user.id,
				name: user.name,
			},
		});

		const refreshToken = await signRefreshToken({
			jwt: this.jwt,
			config: this.config,
			payload: {
				sub: user.id,
				name: user.name,
				jti,
			},
		});

		const decoded: any = this.jwt.decode(refreshToken);
		const expSec =
			typeof decoded === "object" && decoded?.exp
				? decoded.exp
				: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7;
		const exp = new Date(expSec * 1000);

		return { accessToken, refreshToken, jti, exp };
	}

	/**
	 * RefreshToken 해시화 (bcrypt + pepper)
	 */
	private async hashToken(token: string): Promise<string> {
		return bcrypt.hash(token + this.jwtRefresh.pepper, 10);
	}
}

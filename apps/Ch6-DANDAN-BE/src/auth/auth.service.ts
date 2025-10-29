import { randomUUID } from "node:crypto";
import { RefreshToken } from "@auth/entity/refresh-token.entity";
import { signAccessToken, signRefreshToken } from "@auth/util/jwt.util";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { InjectRepository } from "@nestjs/typeorm";
import { User } from "@user/entity/user.entity";
import * as bcrypt from "bcrypt";
import { Repository } from "typeorm";
import {
	JWT_CONFIG_KEY,
	JWT_REFRESH_CONFIG_KEY,
	JwtConfigType,
	JwtRefreshConfigType,
} from "@/config/jwt.config";

@Injectable()
export class AuthService {
	constructor(
		@InjectRepository(User) private readonly users: Repository<User>,
		@InjectRepository(RefreshToken)
		private readonly refreshRepo: Repository<RefreshToken>,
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
		const user = this.users.create({
			name: input.name,
			profileUrl: input.profileUrl ?? null,
			isGuest: true,
		});
		await this.users.save(user);

		const { accessToken, refreshToken, jti, exp } =
			await this.issueTokens(user);
		await this.saveHashedRefresh(jti, refreshToken, user, exp);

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

		if (payload.typ !== "refresh" || !payload.jti || !payload.sub) {
			throw new UnauthorizedException(
				"리프레시 토큰 클레임이 올바르지 않습니다.",
			);
		}

		// 2) 토큰 레코드 조회 및 검증
		const tokenRow = await this.refreshRepo.findOne({
			where: { jti: payload.jti },
			relations: ["user"],
		});
		if (!tokenRow || tokenRow.revoked) {
			throw new UnauthorizedException(
				"리프레시 토큰이 폐기되었거나 존재하지 않습니다.",
			);
		}
		if (tokenRow.expiresAt.getTime() < Date.now()) {
			tokenRow.revoked = true;
			await this.refreshRepo.save(tokenRow);
			throw new UnauthorizedException("리프레시 토큰이 만료되었습니다.");
		}

		// 3) 해시 일치 확인
		const ok = await bcrypt.compare(
			refreshToken + this.jwtRefresh.pepper,
			tokenRow.hash,
		);
		if (!ok) {
			tokenRow.revoked = true;
			await this.refreshRepo.save(tokenRow);
			throw new UnauthorizedException("리프레시 토큰이 일치하지 않습니다.");
		}

		// 4) 회전: 기존 토큰 폐기, 새 토큰 발급 및 저장
		tokenRow.revoked = true;
		await this.refreshRepo.save(tokenRow);

		const user = tokenRow.user;
		const {
			accessToken,
			refreshToken: newRt,
			jti: newJti,
			exp,
		} = await this.issueTokens(user);
		await this.saveHashedRefresh(newJti, newRt, user, exp);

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

	private async saveHashedRefresh(
		jti: string,
		token: string,
		user: User,
		expiresAt: Date,
	) {
		const hash = await bcrypt.hash(token + this.jwtRefresh.pepper, 10);
		const row = this.refreshRepo.create({
			jti,
			hash,
			user,
			expiresAt,
			revoked: false,
		});
		await this.refreshRepo.save(row);
	}
}

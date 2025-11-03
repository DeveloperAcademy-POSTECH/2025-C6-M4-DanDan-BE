import { IS_PUBLIC_KEY } from "@common/decorator/public.decorator";
import {
	CanActivate,
	ExecutionContext,
	Inject,
	Injectable,
	UnauthorizedException,
} from "@nestjs/common";
import { ConfigType } from "@nestjs/config";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { Request } from "express";
import { JWT_ACCESS_PAYLOAD_TYPE, jwtConfig } from "@/config/jwt.config";

@Injectable()
export class JwtAuthGuard implements CanActivate {
	constructor(
		private readonly reflector: Reflector,
		private readonly jwt: JwtService,
		@Inject(jwtConfig.KEY)
		private readonly jwtCfg: ConfigType<typeof jwtConfig>,
	) {}

	canActivate(context: ExecutionContext): boolean | Promise<boolean> {
		const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
			context.getHandler(),
			context.getClass(),
		]);
		if (isPublic) return true;

		const request = context.switchToHttp().getRequest<Request>();
		const auth =
			request.headers["authorization"] || request.headers["Authorization"];
		if (!auth || Array.isArray(auth)) {
			throw new UnauthorizedException("인증 토큰이 필요합니다.");
		}

		const match = /^Bearer\s+(.+)$/i.exec(auth);
		if (!match) {
			throw new UnauthorizedException("Bearer 토큰 형식이 아닙니다.");
		}

		const token = match[1];
		if (!this.jwtCfg?.secret) {
			throw new UnauthorizedException("JWT 설정이 올바르지 않습니다.");
		}

		try {
			const payload = this.jwt.verify(token, {
				secret: this.jwtCfg.secret,
				issuer: this.jwtCfg.signOptions?.issuer,
				audience: this.jwtCfg.signOptions?.audience as string,
			});

			// 액세스 토큰 타입 검증
			if (payload.type !== JWT_ACCESS_PAYLOAD_TYPE) {
				throw new UnauthorizedException(
					"액세스 토큰 타입이 올바르지 않습니다.",
				);
			}

			console.debug("jwtAuthGuard - payload", JSON.stringify(payload));

			request["user"] = {
				id: payload.sub as string,
				name: payload.name as string,
			};
			return true;
		} catch (error) {
			if (error instanceof UnauthorizedException) {
				throw error;
			}
			throw new UnauthorizedException("액세스 토큰이 유효하지 않습니다.");
		}
	}
}

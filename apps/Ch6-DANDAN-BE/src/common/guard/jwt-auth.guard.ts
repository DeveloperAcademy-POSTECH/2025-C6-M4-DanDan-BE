import { IS_PUBLIC_KEY } from "@common/decorator/public.decorator";
import {
	CanActivate,
	ExecutionContext,
	Injectable,
	UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { Request } from "express";
import {
	JWT_ACCESS_PAYLOAD_TYPE,
	JWT_CONFIG_KEY,
	JwtConfigType,
} from "@/config/jwt.config";

@Injectable()
export class JwtAuthGuard implements CanActivate {
	constructor(
		private readonly reflector: Reflector,
		private readonly jwt: JwtService,
		private readonly config: ConfigService,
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
		const jwtCfg = this.config.get<JwtConfigType>(JWT_CONFIG_KEY);
		if (!jwtCfg?.secret) {
			throw new UnauthorizedException("JWT 설정이 올바르지 않습니다.");
		}

		try {
			const payload = this.jwt.verify(token, {
				secret: jwtCfg.secret as string,
				issuer: (jwtCfg.signOptions as any)?.issuer,
				audience: (jwtCfg.signOptions as any)?.audience,
			} as any);

			// 액세스 토큰 타입 검증
			if (payload.typ !== JWT_ACCESS_PAYLOAD_TYPE) {
				throw new UnauthorizedException(
					"액세스 토큰 타입이 올바르지 않습니다.",
				);
			}

			(request as any).user = payload;
			return true;
		} catch (error) {
			if (error instanceof UnauthorizedException) {
				throw error;
			}
			throw new UnauthorizedException("액세스 토큰이 유효하지 않습니다.");
		}
	}
}

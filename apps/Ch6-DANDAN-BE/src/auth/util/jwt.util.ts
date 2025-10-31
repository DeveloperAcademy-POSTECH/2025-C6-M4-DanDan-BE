import type { JwtService } from "@nestjs/jwt";
import {
	JWT_ACCESS_PAYLOAD_TYPE,
	JWT_REFRESH_PAYLOAD_TYPE,
	type JwtConfigType,
	type JwtRefreshConfigType,
} from "@/config/jwt.config";

/**
 * Access Token 발급 유틸리티
 */
export async function signAccessToken(options: {
	jwt: JwtService;
	jwtConfig: JwtConfigType;
	payload: {
		sub: string;
		name: string;
		[key: string]: any;
	};
}): Promise<string> {
	const { jwt, jwtConfig, payload } = options;

	return jwt.signAsync(
		{
			...payload,
			typ: JWT_ACCESS_PAYLOAD_TYPE,
			type: JWT_ACCESS_PAYLOAD_TYPE,
		},
		{
			secret: jwtConfig.secret,
			expiresIn: jwtConfig.signOptions?.expiresIn,
			issuer: jwtConfig.signOptions?.issuer,
			audience: jwtConfig.signOptions?.audience,
		},
	);
}

/**
 * Refresh Token 발급 유틸리티
 */
export async function signRefreshToken(options: {
	jwt: JwtService;
	jwtRefreshConfig: JwtRefreshConfigType;
	payload: {
		sub: string;
		name: string;
		jti: string;
		[key: string]: any;
	};
}): Promise<string> {
	const { jwt, jwtRefreshConfig, payload } = options;

	return jwt.signAsync(
		{
			...payload,
			typ: JWT_REFRESH_PAYLOAD_TYPE,
			type: JWT_REFRESH_PAYLOAD_TYPE,
		},
		{
			secret: jwtRefreshConfig.secret,
			expiresIn: jwtRefreshConfig.expiresIn,
			issuer: jwtRefreshConfig.issuer,
			audience: jwtRefreshConfig.audience,
		},
	);
}

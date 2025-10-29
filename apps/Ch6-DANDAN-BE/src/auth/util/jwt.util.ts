import type { ConfigService } from "@nestjs/config";
import type { JwtService } from "@nestjs/jwt";
import {
	JWT_ACCESS_PAYLOAD_TYPE,
	JWT_CONFIG_KEY,
	JWT_REFRESH_CONFIG_KEY,
	JWT_REFRESH_PAYLOAD_TYPE,
	type JwtConfigType,
	type JwtRefreshConfigType,
} from "@/config/jwt.config";

/**
 * Access Token 발급 유틸리티
 */
export async function signAccessToken(options: {
	jwt: JwtService;
	config: ConfigService;
	payload: {
		sub: string;
		name: string;
		[key: string]: any;
	};
}): Promise<string> {
	const { jwt, config, payload } = options;
	const jwtConfig = config.get<JwtConfigType>(JWT_CONFIG_KEY);

	return jwt.signAsync(
		{
			...payload,
			typ: JWT_ACCESS_PAYLOAD_TYPE,
			type: JWT_ACCESS_PAYLOAD_TYPE,
		},
		{
			secret: jwtConfig?.secret as string,
			expiresIn: jwtConfig?.signOptions?.expiresIn,
			issuer: jwtConfig?.signOptions?.issuer,
			audience: jwtConfig?.signOptions?.audience,
		},
	);
}

/**
 * Refresh Token 발급 유틸리티
 */
export async function signRefreshToken(options: {
	jwt: JwtService;
	config: ConfigService;
	payload: {
		sub: string;
		name: string;
		jti: string;
		[key: string]: any;
	};
}): Promise<string> {
	const { jwt, config, payload } = options;
	const refreshConfig = config.get<JwtRefreshConfigType>(
		JWT_REFRESH_CONFIG_KEY,
	);

	return jwt.signAsync(
		{
			...payload,
			typ: JWT_REFRESH_PAYLOAD_TYPE,
			type: JWT_REFRESH_PAYLOAD_TYPE,
		},
		{
			secret: refreshConfig?.secret as string,
			expiresIn: refreshConfig?.expiresIn,
			issuer: refreshConfig?.issuer,
			audience: refreshConfig?.audience,
		},
	);
}

import {
	JWT_ACCESS_PAYLOAD_TYPE,
	JWT_CONFIG_KEY,
	JWT_REFRESH_CONFIG_KEY,
	JWT_REFRESH_PAYLOAD_TYPE,
	JwtConfigType,
	JwtRefreshConfigType,
} from "@config/jwt.config";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";

interface SignAccessParam {
	jwt: JwtService;
	config: ConfigService;
	payload: {
		sub: string;
		name: string;
		deviceId?: string;
	};
}

interface SignRefreshParams {
	jwt: JwtService;
	config: ConfigService;
	payload: {
		sub: string;
		name: string;
		jti: string;
		deviceId?: string;
	};
}

export async function signAccessToken({
	jwt,
	config,
	payload,
}: SignAccessParam): Promise<string> {
	const {
		secret,
		signOptions: { expiresIn, issuer, audience },
	} = config.get<JwtConfigType>(JWT_CONFIG_KEY);
	return jwt.signAsync(
		{ ...payload, type: JWT_ACCESS_PAYLOAD_TYPE },
		{ secret, expiresIn, issuer, audience },
	);
}

export async function signRefreshToken({
	jwt,
	config,
	payload,
}: SignRefreshParams): Promise<string> {
	const { secret, expiresIn, issuer, audience } =
		config.get<JwtRefreshConfigType>(JWT_REFRESH_CONFIG_KEY);

	return jwt.signAsync(
		{ ...payload, type: JWT_REFRESH_PAYLOAD_TYPE },
		{ secret, issuer, audience, expiresIn: expiresIn },
	);
}

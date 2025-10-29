import { registerAs } from "@nestjs/config";
import { JwtModuleOptions } from "@nestjs/jwt";
import Joi from "joi";

type Unit =
	| "Years"
	| "Year"
	| "Yrs"
	| "Yr"
	| "Y"
	| "Weeks"
	| "Week"
	| "W"
	| "Days"
	| "Day"
	| "D"
	| "Hours"
	| "Hour"
	| "Hrs"
	| "Hr"
	| "H"
	| "Minutes"
	| "Minute"
	| "Mins"
	| "Min"
	| "M"
	| "Seconds"
	| "Second"
	| "Secs"
	| "Sec"
	| "s"
	| "Milliseconds"
	| "Millisecond"
	| "Msecs"
	| "Msec"
	| "Ms";

type UnitAnyCase = Unit | Uppercase<Unit> | Lowercase<Unit>;

export type StringValue =
	| `${number}`
	| `${number}${UnitAnyCase}`
	| `${number} ${UnitAnyCase}`;

// 만약 숫자 문자열("3600")이 오면 number로, 그 외에는 소문자 문자열("1h")로 정규화
const normalizeExpiresIn = (
	v: string | undefined,
	def: StringValue,
): StringValue | number => {
	if (!v) return def;
	const trimmed = v.trim();
	if (/^\d+$/.test(trimmed)) return Number(trimmed);
	return trimmed.toLowerCase() as StringValue;
};

export const JWT_ACCESS_TYPE = Symbol("ACCESS");
export const JWT_ACCESS_PAYLOAD_TYPE = JWT_ACCESS_TYPE.toString();
export const JWT_CONFIG_KEY = Symbol("jwt");
// export type JwtConfigType = JwtModuleOptions;

export interface JwtConfigType extends JwtModuleOptions {
	secret: string;
}

// Access/Refresh 공통 기본값 상수 (개발 환경 기준)
export const DEFAULT_JWT_ENV = {
	JWT_SECRET: "dev-access-secret",
	JWT_EXPIRES_IN: "1h", // jsonwebtoken/ms 포맷: 60, '60', '1h', '7d' 등 허용
	JWT_ISS: "pohang-forest-walk",
	JWT_AUD: "pohang-forest-walk-user",

	JWT_REFRESH_SECRET: "dev-refresh-secret",
	JWT_REFRESH_EXPIRES_IN: "7d",
	JWT_REFRESH_PEPPER: "dev-refresh-pepper",
} as const;

export const jwtConfig = registerAs(
	JWT_CONFIG_KEY,
	(): JwtModuleOptions => ({
		secret: process.env.JWT_SECRET ?? DEFAULT_JWT_ENV.JWT_SECRET,
		signOptions: {
			expiresIn: normalizeExpiresIn(
				process.env.JWT_EXPIRES_IN,
				DEFAULT_JWT_ENV.JWT_EXPIRES_IN,
			),
			issuer: process.env.JWT_ISS ?? DEFAULT_JWT_ENV.JWT_ISS,
			audience: process.env.JWT_AUD ?? DEFAULT_JWT_ENV.JWT_AUD,
		},
	}),
);

export const JWT_REFRESH_TYPE = Symbol("REFRESH");
export const JWT_REFRESH_PAYLOAD_TYPE = JWT_REFRESH_TYPE.toString();
export const JWT_REFRESH_CONFIG_KEY = Symbol("jwtRefresh");
export interface JwtRefreshConfigType {
	secret: string;
	expiresIn: number | StringValue;
	issuer: string;
	audience: string;
	pepper: string;
}
export const jwtRefreshConfig = registerAs(
	JWT_REFRESH_CONFIG_KEY,
	(): JwtRefreshConfigType => ({
		secret:
			process.env.JWT_REFRESH_SECRET ?? DEFAULT_JWT_ENV.JWT_REFRESH_SECRET,
		expiresIn: normalizeExpiresIn(
			process.env.JWT_REFRESH_EXPIRES_IN,
			DEFAULT_JWT_ENV.JWT_REFRESH_EXPIRES_IN,
		),
		pepper:
			process.env.JWT_REFRESH_PEPPER ?? DEFAULT_JWT_ENV.JWT_REFRESH_PEPPER,
		issuer: process.env.JWT_ISS ?? DEFAULT_JWT_ENV.JWT_ISS,
		audience: process.env.JWT_AUD ?? DEFAULT_JWT_ENV.JWT_AUD,
	}),
);

export const jwtEnvValidationSchema = Joi.object({
	// Access
	JWT_SECRET: Joi.string()
		.min(10)
		.when("NODE_ENV", {
			is: "production",
			// biome-ignore lint/suspicious/noThenProperty: Joi에서는 정상
			then: Joi.required(),
			otherwise: Joi.string().default(DEFAULT_JWT_ENV.JWT_SECRET),
		}),
	JWT_EXPIRES_IN: Joi.alternatives()
		.try(
			Joi.string().pattern(/^\d+(ms|s|m|h|d)$/i),
			Joi.number()
				.integer()
				.min(1), // 초 단위 숫자도 허용
		)
		.default(DEFAULT_JWT_ENV.JWT_EXPIRES_IN),
	JWT_ISS: Joi.string().default(DEFAULT_JWT_ENV.JWT_ISS),
	JWT_AUD: Joi.string().default(DEFAULT_JWT_ENV.JWT_AUD),

	// Refresh
	JWT_REFRESH_SECRET: Joi.string()
		.min(10)
		.when("NODE_ENV", {
			is: "production",
			// biome-ignore lint/suspicious/noThenProperty: Joi에서는 정상
			then: Joi.required(),
			otherwise: Joi.string().default(DEFAULT_JWT_ENV.JWT_REFRESH_SECRET),
		}),
	JWT_REFRESH_EXPIRES_IN: Joi.alternatives()
		.try(
			Joi.string().pattern(/^\d+(ms|s|m|h|d)$/i),
			Joi.number().integer().min(1),
		)
		.default(DEFAULT_JWT_ENV.JWT_REFRESH_EXPIRES_IN),
	JWT_REFRESH_PEPPER: Joi.string()
		.min(8)
		.default(DEFAULT_JWT_ENV.JWT_REFRESH_PEPPER),
});

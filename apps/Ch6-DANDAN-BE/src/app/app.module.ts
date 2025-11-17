import { GlobalExceptionFilter } from "@common/filter";
import { JwtAuthGuard } from "@common/guard/jwt-auth.guard";
import { TransformResponseInterceptor } from "@common/interceptor";
import { RateLimitMiddleware } from "@common/middleware/rate-limit.middleware";
import { SecurityMiddleware } from "@common/middleware/security.middleware";
import { MetricsService } from "@common/service/metrics.service";
import appConfig, {
	APP_CONFIG_KEY,
	appEnvValidationSchema,
} from "@config/app.config";
import databaseConfig, {
	DATABASE_CONFIG_KEY,
	databaseEnvValidationSchema,
} from "@config/database.config";
import storageConfig, {
	storageValidationSchema,
} from "@config/file-storage.config";
import {
	JWT_CONFIG_KEY,
	JwtConfigType,
	jwtConfig,
	jwtEnvValidationSchema,
	jwtRefreshConfig,
} from "@config/jwt.config";
import LoggerConfig, { LOGGER_CONFIG_KEY } from "@config/logger.config";
import redisConfig, {
	REDIS_CONFIG_KEY,
	RedisConfigType,
	redisEnvValidationSchema,
} from "@config/redis.config";
import { HealthModule } from "@health/health.module";
import KeyvRedis from "@keyv/redis";
import { CacheModule } from "@nestjs/cache-manager";
import {
	MiddlewareConsumer,
	Module,
	NestModule,
	RequestMethod,
} from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { EventEmitterModule } from "@nestjs/event-emitter";
import { JwtModule } from "@nestjs/jwt";
import { ScheduleModule } from "@nestjs/schedule";
import { ThrottlerModule } from "@nestjs/throttler";
import { TypeOrmModule } from "@nestjs/typeorm";
import Joi from "joi";
import { WinstonModule } from "nest-winston";
import { AnalyticsModule } from "@/analytics/analytics.module";
import { AuthModule } from "@/auth/auth.module";
import { ConquestModule } from "@/conquest/conquest.module";
import { ScoreModule } from "@/score/score.module";
import { StorageModule } from "@/storage/storage.module";
import { UserModule } from "@/user/user.module";
import { WalkModule } from "@/walk/walk.module";
import { ZoneModule } from "@/zone/zone.module";

@Module({
	imports: [
		// Config
		ConfigModule.forRoot({
			isGlobal: true,
			load: [
				appConfig,
				databaseConfig,
				redisConfig,
				LoggerConfig,
				storageConfig,
				jwtConfig,
				jwtRefreshConfig,
			],
			envFilePath: [
				`${process.cwd()}/.env.${process.env.NODE_ENV || "development"}`,
				// `${process.cwd()}/.env`,
			],
			// todo: 제대로 유효성 체크하는지 확인할 필요가 있음
			validationSchema: Joi.object()
				.concat(appEnvValidationSchema)
				.concat(databaseEnvValidationSchema)
				.concat(redisEnvValidationSchema)
				.concat(jwtEnvValidationSchema)
				.concat(storageValidationSchema),
			validationOptions: {
				abortEarly: false,
				allowUnknown: true,
			},
		}),
		// Database Config
		TypeOrmModule.forRootAsync({
			imports: [ConfigModule],
			useFactory: (configService: ConfigService) =>
				configService.get(DATABASE_CONFIG_KEY),
			inject: [ConfigService],
		}),
		// Redis Config
		CacheModule.registerAsync({
			imports: [ConfigModule],
			useFactory: (configService: ConfigService) => {
				const redisConfig =
					configService.get<RedisConfigType>(REDIS_CONFIG_KEY);
				return {
					stores: [
						new KeyvRedis({
							url: `redis://${redisConfig.host}:${redisConfig.port}`,
							password: redisConfig.password,
							database: redisConfig.database,
						}),
					],
					ttl: redisConfig.ttl,
				};
			},
			isGlobal: true,
			inject: [ConfigService],
		}),
		// Jwt Module Config
		JwtModule.registerAsync({
			imports: [ConfigModule],
			useFactory: (configService: ConfigService) => {
				const jwtConfig = configService.get<JwtConfigType>(JWT_CONFIG_KEY);
				return {
					secret: jwtConfig.secret,
					signOptions: jwtConfig.signOptions,
				};
			},
			inject: [ConfigService],
			global: true,
		}),
		// Winston Logger Module Config
		WinstonModule.forRootAsync({
			imports: [ConfigModule],
			useFactory: (configService: ConfigService) =>
				configService.get(LOGGER_CONFIG_KEY),
			inject: [ConfigService],
		}),
		// Rate Limiting Module
		ThrottlerModule.forRootAsync({
			imports: [ConfigModule],
			useFactory: (configService: ConfigService) => {
				const appConfig = configService.get(APP_CONFIG_KEY);
				return [
					{
						name: "short",
						ttl: 1000, // 1초
						limit: 10, // 1초당 10개 요청
					},
					{
						name: "medium",
						ttl: 10000, // 10초
						limit: 50, // 10초당 50개 요청
					},
					{
						name: "long",
						ttl: 60000, // 1분
						limit: appConfig.rateLimitMax || 100, // 1분당 100개 요청
					},
				];
			},
			inject: [ConfigService],
		}),
		// Event Emitter Module (비동기 이벤트 처리)
		EventEmitterModule.forRoot({
			wildcard: false,
			delimiter: ".",
			newListener: false,
			removeListener: false,
			maxListeners: 10,
			verboseMemoryLeak: false,
			ignoreErrors: false,
		}),
		// Schedule Module (Cron Jobs)
		ScheduleModule.forRoot(),

		// Business Modules
		StorageModule,
		HealthModule,
		UserModule,
		AuthModule,
		ConquestModule,
		WalkModule,
		ZoneModule,
		ScoreModule,
		AnalyticsModule,
	],
	controllers: [],
	providers: [
		SecurityMiddleware,
		RateLimitMiddleware,
		MetricsService,
		{
			provide: APP_FILTER,
			useClass: GlobalExceptionFilter,
		},
		{
			provide: APP_INTERCEPTOR,
			useClass: TransformResponseInterceptor,
		},
		{
			provide: APP_GUARD,
			useClass: JwtAuthGuard,
		},
	],
})
export class AppModule implements NestModule {
	configure(consumer: MiddlewareConsumer) {
		// 보안 미들웨어를 모든 경로에 적용
		consumer
			.apply(SecurityMiddleware)
			.forRoutes({ path: `*path`, method: RequestMethod.ALL });
		// Rate Limiting 미들웨어를 API 경로에만 적용
		consumer
			.apply(RateLimitMiddleware)
			.forRoutes({ path: `*path`, method: RequestMethod.ALL });
	}
}

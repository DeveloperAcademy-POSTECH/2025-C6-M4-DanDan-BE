import { LoggingInterceptor } from "@common/interceptor";
import { MetricsService } from "@common/service/metrics.service";
import {
	APP_CONFIG_KEY,
	AppConfigType,
	envSchemaValues,
} from "@config/app.config";
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import helmet from "helmet";
import {
	WINSTON_MODULE_NEST_PROVIDER,
	WINSTON_MODULE_PROVIDER,
} from "nest-winston";
import { AppModule } from "./app/app.module";

async function bootstrap() {
	const app = await NestFactory.create(AppModule);

	const configService = app.get(ConfigService);
	const appConfig = configService.get<AppConfigType>(APP_CONFIG_KEY);

	// Winston 로거 사용 -- 이후에 커스텀 로거로 변경 가능
	const logger = app.get(WINSTON_MODULE_NEST_PROVIDER);
	app.useLogger(logger);

	// 보안 헤더 설정(Helmet)
	app.use(
		helmet({
			contentSecurityPolicy: {
				directives: {
					defaultSrc: ["'self'"],
					styleSrc: ["'self'", "'unsafe-inline'"],
					scriptSrc: ["'self'"],
					imgSrc: ["'self'", "data:", "https:"],
				},
			},
		}),
	);

	// 요청 크기 제한 설정
	app.use((req, res, next) => {
		const contentLength = req.headers["content-length"];
		const maxSize =
			parseInt(appConfig.requestSizeLimit.replace("mb", ""), 10) * 1024 * 1024;

		if (contentLength && parseInt(contentLength, 10) > maxSize) {
			return res.status(413).json({
				statusCode: 413,
				message: `요청 크기가 너무 큽니다. 최대 ${appConfig.requestSizeLimit}까지 허용됩니다.`,
				error: "Payload Too Large",
				timestamp: new Date().toISOString(),
				path: req.url,
			});
		}
		next();
	});

	// CORS 설정
	app.enableCors({
		origin: (origin, callback) => {
			console.debug(
				`----------------------enableCors - origin - appConfig: ${JSON.stringify(appConfig)}--------------------------\n\n\n`,
			);
			console.debug(
				`----------------------enableCors - origin - appConfig.corsOrigin: ${JSON.stringify(appConfig.corsOrigins)}--------------------------`,
			);
			console.debug(
				`----------------------enableCors - origin: ${origin}--------------------------`,
			);
			// origin이 없는 경우 (모바일 앱 등) 허용
			if (!origin) return callback(null, true);

			console.debug(
				`----------------------enableCors 1 - origin: ${origin}--------------------------`,
			);

			// 허용된 origin 목록에 있는지 확인
			if (appConfig.corsOrigins.includes(origin)) {
				return callback(null, true);
			}
			console.debug(
				`----------------------enableCors 2 - origin: ${origin}--------------------------`,
			);

			// 개발 환경에서는 localhost 허용
			if (
				appConfig.nodeEnv === envSchemaValues.NODE_ENV.development &&
				origin.includes("localhost")
			) {
				return callback(null, true);
			}
			console.debug(
				`----------------------enableCors 3 - origin: ${origin}--------------------------`,
			);

			return callback(new Error("CORS 정책에 의해 차단되었습니다."), false);
		},
		methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
		allowedHeaders: [
			"Content-Type",
			"Authorization",
			"X-Requested-With",
			"Accept",
			"Origin",
			"Cache-Control",
			"X-File-Name",
		],
		credentials: true, // 쿠키를 포함한 요청 허용
		maxAge: 86400, // CORS preflight 요청 캐시 시간 (24시간)
	});

	// 글로벌 인터셉터 설정 (의존성 주입을 위해 앱에서 가져오기) -- Token명은 MetricsService
	const winstonLogger = app.get(WINSTON_MODULE_PROVIDER);
	const metricsService = app.get(MetricsService);
	app.useGlobalInterceptors(
		new LoggingInterceptor(winstonLogger, metricsService),
	);

	// 글로벌 파이프 설정 (검증)
	app.useGlobalPipes(
		new ValidationPipe({
			whitelist: true, // DTO에 정의되지 않은 속성 제거
			forbidNonWhitelisted: true, // 화이트리스트에 없는 속성은 에
			transform: true, // 요청 데이터를 DTO로 변환
			transformOptions: {
				enableImplicitConversion: true, // 자동 타입 변환 활성화
			},
		}),
	);

	// API prifix 설정
	app.setGlobalPrefix(appConfig.apiPrefix);

	// Swagger 설정 (API 문서화)
	const config = new DocumentBuilder()
		.setTitle("DANDAN 백엔드 API")
		.setDescription("DANDAN RESTful API 서버")
		.setVersion("1.0")
		.addBearerAuth(
			{
				type: "http",
				scheme: "bearer",
				bearerFormat: "JWT",
				name: "JWT",
				description: "JWT 토큰을 입력하세요",
				in: "header",
			},
			"access-token",
		)
		.build();

	const document = SwaggerModule.createDocument(app, config);
	SwaggerModule.setup(`${appConfig.apiPrefix}/docs`, app, document, {
		swaggerOptions: {
			persistAuthorization: true,
		},
	});

	// server 시작
	const port = appConfig.port;
	await app.listen(port);

	// const logger = new Logger("Bootstrap");
	logger.log(
		`🚀 애플리케이션이 실행되었습니다: http://localhost:${port}/${appConfig.apiPrefix}`,
	);

	if (appConfig.nodeEnv === "development") {
		logger.log(
			`📚 API 문서: http://localhost:${port}/${appConfig.apiPrefix}/docs`,
		);
	}
}

bootstrap();

import { ApiExtraModels, ApiProperty, getSchemaPath } from "@nestjs/swagger";

export class ServiceStatus {
	@ApiProperty({
		description: "서비스 상태",
		enum: ["healthy", "unhealthy", "warning"],
		example: "healthy",
	})
	status: "healthy" | "unhealthy" | "warning";

	@ApiProperty({
		description: "응답 시간",
		example: "5ms",
	})
	responseTime: string;

	@ApiProperty({
		description: "에러 메시지 (상태가 unhealthy인 경우)",
		required: false,
		example: "Connection timeout",
	})
	error?: string;

	@ApiProperty({
		description: "추가 상세 정보",
		required: false,
		example: { type: "PostgreSQL", connected: true },
	})
	details?: Record<string, any>;
}

@ApiExtraModels(ServiceStatus)
export class HealthCheckResponse {
	@ApiProperty({
		description: "전체 상태",
		enum: ["ok", "warning", "error"],
		example: "ok",
	})
	status: "ok" | "warning" | "error";

	@ApiProperty({
		description: "체크 시간",
		example: "2024-01-15T10:30:00.000Z",
	})
	timestamp: string;

	@ApiProperty({
		description: "서버 가동 시간",
		example: "3600s",
	})
	uptime: string;

	@ApiProperty({
		description: "애플리케이션 버전",
		example: "1.0.0",
	})
	version: string;

	@ApiProperty({
		description: "실행 환경",
		example: "development",
	})
	environment: string;

	@ApiProperty({
		description: "각 서비스별 상태",
		type: "object",
		// Swagger에서 ServiceStatus 클래스 참조
		additionalProperties: { $ref: getSchemaPath(ServiceStatus) },
	})
	services: Record<string, ServiceStatus>;
}

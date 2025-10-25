import { Public } from "@common/decorator/public.decorator";
import {
	ApiErrorResponseData,
	ApiOkResponseData,
} from "@common/decorator/swagger-response.decorator";
import { HealthCheckResponse } from "@health/dto";
import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import {
	HealthCheck,
	HealthCheckResult,
	HealthCheckService,
} from "@nestjs/terminus";
import { HealthService } from "./health.service";

@ApiTags("헬스 체크")
@Controller("health")
@Public()
export class HealthController {
	constructor(
		private readonly healthService: HealthService,
		private readonly health: HealthCheckService,
	) {}

	@Get()
	@ApiOperation({
		summary: "기본 헬스 체크",
		description: "애플리케이션의 기본 상태를 확인합니다.",
	})
	@ApiOkResponseData(HealthCheckResponse, "헬스 체크 성공")
	async check(): Promise<HealthCheckResponse> {
		return this.healthService.getBasicHealth();
	}

	@Get("detailed")
	@ApiOperation({
		summary: "상세 헬스 체크",
		description: "데이터베이스, 캐시 등 모든 의존성의 상태를 확인합니다.",
	})
	@ApiOkResponseData(HealthCheckResponse, "상세 헬스 체크 성공")
	async detailedCheck(): Promise<HealthCheckResponse> {
		return this.healthService.getDetailedHealth();
	}

	@Get("ready")
	@ApiOperation({
		summary: "준비 상태 체크",
		description: "애플리케이션이 요청을 처리할 준비가 되었는지 확인합니다.",
	})
	@ApiOkResponseData(Object, "준비 상태 확인 성공")
	async readiness(): Promise<{ status: string; ready: boolean }> {
		const isReady = await this.healthService.isReady();
		return {
			status: isReady ? "ok" : "error",
			ready: isReady,
		};
	}

	@Get("live")
	@ApiOperation({
		summary: "생존 상태 체크",
		description: "애플리케이션이 살아있는지 확인합니다.",
	})
	@ApiOkResponseData(Object, "생존 상태 확인 성공")
	async liveness(): Promise<{ status: string; alive: boolean }> {
		return {
			status: "ok",
			alive: true,
		};
	}

	@Get("metrics")
	@ApiOperation({
		summary: "성능 메트릭 조회",
		description: "애플리케이션의 성능 메트릭을 조회합니다.",
	})
	@ApiOkResponseData(Object, "메트릭 조회 성공")
	async metrics(): Promise<any> {
		return this.healthService.getMetrics();
	}

	@Get("docker")
	@HealthCheck()
	@ApiOperation({
		summary: "Docker/CI 전용 헬스 체크",
		description:
			"Docker 컨테이너와 CI/CD 파이프라인을 위한 빠르고 안정적인 헬스 체크입니다.",
	})
	@ApiOkResponseData(Object, "헬스 체크 성공")
	@ApiErrorResponseData(
		503,
		"헬스 체크 실패 - 서비스 이용 불가",
		"SERVICE_UNAVAILABLE",
		"데이터베이스 또는 Redis 연결 실패",
	)
	async dockerHealthCheck(): Promise<HealthCheckResult> {
		return this.health.check([
			() => this.healthService.checkDatabaseHealth(),
			() => this.healthService.checkRedisHealth(),
		]);
	}

	@Get("minimal")
	@HealthCheck()
	@ApiOperation({
		summary: "최소한의 헬스 체크",
		description: "데이터베이스와 메모리만 체크하는 가벼운 헬스 체크입니다.",
	})
	@ApiOkResponseData(Object, "헬스 체크 성공")
	@ApiErrorResponseData(
		503,
		"헬스 체크 실패",
		"SERVICE_UNAVAILABLE",
		"데이터베이스 연결 실패 또는 메모리 부족",
	)
	async minimalHealthCheck(): Promise<HealthCheckResult> {
		return this.health.check([
			() => this.healthService.checkDatabaseHealth(),
			() => this.healthService.checkMemoryHealth(),
		]);
	}
}

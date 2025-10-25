import { MetricsService } from "@common/service/metrics.service";
import { Module } from "@nestjs/common";
import { TerminusModule } from "@nestjs/terminus";
import { HealthController } from "./health.controller";
import { HealthService } from "./health.service";

@Module({
	imports: [TerminusModule],
	controllers: [HealthController],
	providers: [HealthService, MetricsService],
	exports: [HealthService],
})
export class HealthModule {}

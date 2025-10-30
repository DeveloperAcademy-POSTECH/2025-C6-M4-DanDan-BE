import { MetricsService } from "@common/service/metrics.service";
import { Module } from "@nestjs/common";
import { TerminusModule } from "@nestjs/terminus";
import { StorageModule } from "@/storage/storage.module";
import { HealthController } from "./health.controller";
import { HealthService } from "./health.service";

@Module({
	imports: [TerminusModule, StorageModule],
	controllers: [HealthController],
	providers: [HealthService, MetricsService],
	exports: [HealthService],
})
export class HealthModule {}

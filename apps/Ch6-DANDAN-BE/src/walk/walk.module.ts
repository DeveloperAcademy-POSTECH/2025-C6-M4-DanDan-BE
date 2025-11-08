import { forwardRef, Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConquestModule } from "@/conquest/conquest.module";
import { ScoreModule } from "@/score/score.module";
import { UserModule } from "@/user/user.module";
import { ZoneModule } from "@/zone/zone.module";
import { WalkController } from "./controller/walk.controller";
import { DailyZoneCheck } from "./entity/daily-zone-check.entity";
import { WalkCompletion } from "./entity/walk-completion.entity";
import { DailyZoneCheckRepository } from "./repository/daily-zone-check.repository";
import { WalkCompletionRepository } from "./repository/walk-completion.repository";
import { WalkScheduler } from "./scheduler";
import { WalkService } from "./service/walk.service";

@Module({
	imports: [
		TypeOrmModule.forFeature([WalkCompletion, DailyZoneCheck]),
		forwardRef(() => ConquestModule), // ConquestService 사용을 위해 import (순환 의존성 해결)
		ZoneModule,
		UserModule,
		ScoreModule, // ScoreAcquisition entity와 repository는 ScoreModule에서 제공
	],
	controllers: [WalkController],
	providers: [
		WalkService,
		WalkCompletionRepository,
		DailyZoneCheckRepository,
		WalkScheduler,
	],
	exports: [WalkService, WalkCompletionRepository, DailyZoneCheckRepository],
})
export class WalkModule {}

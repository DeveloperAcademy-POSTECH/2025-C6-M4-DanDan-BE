import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConquestModule } from "@/conquest/conquest.module";
import { ScoreModule } from "@/score/score.module";
import { UserModule } from "@/user/user.module";
import { ZoneModule } from "@/zone/zone.module";
import { WalkController } from "./controller/walk.controller";
import { DailyZoneCheck } from "./entity/daily-zone-check.entity";
import { ScoreAcquisition } from "./entity/score-acquisition.entity";
import { WalkCompletion } from "./entity/walk-completion.entity";
import { DailyZoneCheckRepository } from "./repository/daily-zone-check.repository";
import { ScoreAcquisitionRepository } from "./repository/score-acquisition.repository";
import { WalkCompletionRepository } from "./repository/walk-completion.repository";
import { WalkService } from "./service/walk.service";

@Module({
	imports: [
		TypeOrmModule.forFeature([
			WalkCompletion,
			ScoreAcquisition,
			DailyZoneCheck,
		]),
		ConquestModule,
		ZoneModule,
		UserModule,
		ScoreModule,
	],
	controllers: [WalkController],
	providers: [
		WalkService,
		WalkCompletionRepository,
		ScoreAcquisitionRepository,
		DailyZoneCheckRepository,
	],
	exports: [
		WalkService,
		WalkCompletionRepository,
		ScoreAcquisitionRepository,
		DailyZoneCheckRepository,
	],
})
export class WalkModule {}

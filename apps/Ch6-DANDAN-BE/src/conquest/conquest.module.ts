import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConquestController } from "./controller/conquest.controller";
import { ConquestPeriod } from "./entity/conquest-period.entity";
import { PeriodTeamMap } from "./entity/period-map.entity";
import { RankSnapshot } from "./entity/rank-snapshot.entity";
import { Team } from "./entity/team.entity";
import { UserPeriodStatus } from "./entity/user-period-status.entity";
import { ZoneConquestStatus } from "./entity/zone-conquest-status.entity";
import { ZoneTeamScore } from "./entity/zone-team-score.entity";
import { ConquestPeriodRepository } from "./repository/conquest-period.repository";
import { PeriodTeamMapRepository } from "./repository/period-team-map.repository";
import { RankSnapshotRepository } from "./repository/rank-snapshot.repository";
import { TeamRepository } from "./repository/team.repository";
import { UserPeriodStatusRepository } from "./repository/user-period-status.repository";
import { ZoneConquestStatusRepository } from "./repository/zone-conquest-status.repository";
import { ZoneTeamScoreRepository } from "./repository/zone-team-score.repository";
import { ConquestService } from "./service/conquest.service";

@Module({
	imports: [
		TypeOrmModule.forFeature([
			ConquestPeriod,
			Team,
			UserPeriodStatus,
			ZoneTeamScore,
			ZoneConquestStatus,
			PeriodTeamMap,
			RankSnapshot,
		]),
	],
	controllers: [ConquestController],
	providers: [
		ConquestService,
		ConquestPeriodRepository,
		TeamRepository,
		UserPeriodStatusRepository,
		ZoneTeamScoreRepository,
		ZoneConquestStatusRepository,
		PeriodTeamMapRepository,
		RankSnapshotRepository,
	],
	exports: [
		ConquestService,
		ConquestPeriodRepository,
		TeamRepository,
		UserPeriodStatusRepository,
		ZoneTeamScoreRepository,
		ZoneConquestStatusRepository,
		PeriodTeamMapRepository,
		RankSnapshotRepository,
	],
})
export class ConquestModule {}

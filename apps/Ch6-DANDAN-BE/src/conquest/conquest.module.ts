import { redisClientProvider } from "@config/redis.provider";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { StorageModule } from "@storage/storage.module";
import { User } from "@user/entity/user.entity";
import { UserRepository } from "@user/repository/user.repository";
import { ZoneModule } from "@zone/zone.module";
import { ScoreModule } from "@/score/score.module";
import { ConquestController } from "./controller/conquest.controller";
import { ConquestPeriod } from "./entity/conquest-period.entity";
import { PeriodUserMap } from "./entity/period-user-map.entity";
import { RankSnapshot } from "./entity/rank-snapshot.entity";
import { Team } from "./entity/team.entity";
import { UserPeriodStatus } from "./entity/user-period-status.entity";
import { ZoneConquestStatus } from "./entity/zone-conquest-status.entity";
import { ZoneTeamScore } from "./entity/zone-team-score.entity";
import { ConquestEventListener } from "./listener/conquest-event.listener";
import { ConquestPeriodRepository } from "./repository/conquest-period.repository";
import { PeriodUserMapRepository } from "./repository/period-user-map.repository";
import { RankSnapshotRepository } from "./repository/rank-snapshot.repository";
import { TeamRepository } from "./repository/team.repository";
import { UserPeriodStatusRepository } from "./repository/user-period-status.repository";
import { ZoneConquestStatusRepository } from "./repository/zone-conquest-status.repository";
import { ZoneTeamScoreRepository } from "./repository/zone-team-score.repository";
import { ConquestScheduler } from "./scheduler/conquest.scheduler";
import { ConquestService } from "./service/conquest.service";
import { RedisCacheService } from "./service/redis-cache.service";

@Module({
	imports: [
		TypeOrmModule.forFeature([
			ConquestPeriod,
			Team,
			UserPeriodStatus,
			ZoneTeamScore,
			ZoneConquestStatus,
			PeriodUserMap,
			RankSnapshot,
			User, // UserRepository 사용을 위해 User 엔티티 등록
		]),
		ScoreModule,
		ZoneModule, // Zone 정보 조회를 위해 import
		StorageModule, // 파일 업로드/삭제를 위해 import
	],
	controllers: [ConquestController],
	providers: [
		redisClientProvider, // ioredis 클라이언트 제공
		ConquestService,
		RedisCacheService,
		ConquestEventListener,
		ConquestScheduler, // Cron Jobs
		ConquestPeriodRepository,
		TeamRepository,
		UserPeriodStatusRepository,
		ZoneTeamScoreRepository,
		ZoneConquestStatusRepository,
		PeriodUserMapRepository,
		RankSnapshotRepository,
		UserRepository, // User 우승 횟수 증가를 위해 사용
	],
	exports: [
		ConquestService,
		ConquestPeriodRepository,
		TeamRepository,
		UserPeriodStatusRepository,
		ZoneTeamScoreRepository,
		ZoneConquestStatusRepository,
		PeriodUserMapRepository,
		RankSnapshotRepository,
	],
})
export class ConquestModule {}

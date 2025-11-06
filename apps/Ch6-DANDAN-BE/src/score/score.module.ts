import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ScoreAcquisition } from "./entity/score-acquisition.entity";
import { ScoreAcquisitionRepository } from "./repository/score-acquisition.repository";

/**
 * 점수 관리 모듈 (독립 모듈 - 순환 참조 해결)
 *
 * WalkModule과 ConquestModule에서 모두 사용하는 ScoreAcquisition을 분리하여
 * 순환 참조 문제를 해결합니다.
 */
@Module({
	imports: [TypeOrmModule.forFeature([ScoreAcquisition])],
	providers: [ScoreAcquisitionRepository],
	exports: [ScoreAcquisitionRepository],
})
export class ScoreModule {}

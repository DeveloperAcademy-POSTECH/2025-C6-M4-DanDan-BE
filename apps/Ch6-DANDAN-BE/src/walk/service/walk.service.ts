import { UserPeriodStatusRepository } from "@conquest/repository/user-period-status.repository";
import { ZoneTeamScoreRepository } from "@conquest/repository/zone-team-score.repository";
import { ConquestService } from "@conquest/service/conquest.service";
import {
	ConflictException,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { UserRepository } from "@user/repository/user.repository";
import { ZoneService } from "@zone/service/zone.service";
import { DataSource } from "typeorm";
import {
	AcquireScoreDto,
	AcquireScoreResponseDto,
	CompleteWalkDto,
	DailyCheckResponseDto,
	DailyCheckStatsDto,
	WalkCompletionResponseDto,
	ZoneCheckStatusDto,
} from "../dto";
import { DailyZoneCheckRepository } from "../repository/daily-zone-check.repository";
import { ScoreAcquisitionRepository } from "../repository/score-acquisition.repository";
import { WalkCompletionRepository } from "../repository/walk-completion.repository";

/**
 * 산책 비즈니스 로직 서비스
 */
@Injectable()
export class WalkService {
	constructor(
		private readonly walkCompletionRepository: WalkCompletionRepository,
		private readonly scoreAcquisitionRepository: ScoreAcquisitionRepository,
		private readonly dailyZoneCheckRepository: DailyZoneCheckRepository,
		private readonly zoneService: ZoneService,
		private readonly conquestService: ConquestService,
		private readonly userPeriodStatusRepository: UserPeriodStatusRepository,
		private readonly zoneTeamScoreRepository: ZoneTeamScoreRepository,
		readonly _userRepository: UserRepository,
		private readonly dataSource: DataSource,
		private readonly eventEmitter: EventEmitter2,
	) {}

	/**
	 * 산책 완료 처리
	 * 프론트엔드에서 산책 완료 검증 후 호출하는 API
	 */
	async completeWalk(
		userId: string,
		dto: CompleteWalkDto,
	): Promise<WalkCompletionResponseDto> {
		// 1. Zone 정보 조회 (존재 여부 확인)
		await this.zoneService.getZoneById(dto.zoneId);

		// 2. 현재 활성 Period 조회
		const currentPeriod = await this.conquestService.getCurrentPeriod();

		// 2-1. UserPeriodStatus 없으면 즉시 생성 (방어 로직)
		// question: 진짜 필요한 로직인지 고민해보기
		let userPeriodStatus =
			await this.userPeriodStatusRepository.findByUserAndPeriod(
				userId,
				currentPeriod.id,
			);

		if (!userPeriodStatus) {
			userPeriodStatus = await this.conquestService.assignTeamToNewUser(
				userId,
				currentPeriod.id,
			);
		}

		// 3. 중복 체크 (오늘 같은 구역 완료했는지)
		const today = new Date();
		today.setHours(0, 0, 0, 0);

		const existing = await this.walkCompletionRepository.findByUserZoneAndDate(
			userId,
			dto.zoneId,
			today,
		);

		if (existing) {
			throw new ConflictException("오늘 이미 해당 구역의 산책을 완료했습니다.");
		}

		// 4. WalkCompletion 생성 (GPS 좌표 없이)
		const walkCompletion =
			await this.walkCompletionRepository.createWalkCompletion({
				userId,
				periodId: currentPeriod.id,
				zoneId: dto.zoneId,
				completionDate: today,
			});

		// 5. DailyZoneCheck 업데이트 (is_completed = true)
		await this.dailyZoneCheckRepository.upsertDailyCheck({
			userId,
			zoneId: dto.zoneId,
			checkDate: today,
			isCompleted: true,
			isScoreAcquired: false,
		});

		return new WalkCompletionResponseDto({
			walkCompletionId: walkCompletion.id,
			canAcquireScore: true,
			message: "산책을 완료했습니다! 점수를 획득하세요.",
		});
	}

	/**
	 * 오늘의 산책 체크 상태 조회
	 */
	async getDailyCheck(userId: string): Promise<DailyCheckResponseDto> {
		// 1. 모든 Zone 조회
		const allZones = await this.zoneService.getAllZones();

		// 2. 오늘 날짜
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		const todayStr = today.toISOString().split("T")[0];

		// 3. 오늘의 DailyZoneCheck 조회
		const dailyChecks = await this.dailyZoneCheckRepository.findByUserAndDate(
			userId,
			today,
		);

		// 4. Map 생성 (zone_id -> DailyZoneCheck)
		const checkMap = new Map();
		for (const check of dailyChecks) {
			checkMap.set(check.zoneId, check);
		}

		// 5. 각 Zone의 상태 계산
		const zoneStatuses: ZoneCheckStatusDto[] = [];
		let completedCount = 0;
		let scoreAcquiredCount = 0;

		for (const zone of allZones) {
			const check = checkMap.get(zone.id);

			const isCompleted = check?.isCompleted || false;
			const isScoreAcquired = check?.isScoreAcquired || false;
			const canAcquireScore = isCompleted && !isScoreAcquired;

			zoneStatuses.push({
				zoneId: zone.id,
				zoneName: zone.zoneName,
				zoneOrder: zone.zoneOrder,
				isCompleted,
				isScoreAcquired,
				canAcquireScore,
			});

			if (isCompleted) completedCount++;
			if (isScoreAcquired) scoreAcquiredCount++;
		}

		// 6. 통계 계산
		const stats: DailyCheckStatsDto = {
			completed: completedCount,
			scoreAcquired: scoreAcquiredCount,
			remaining: 15 - completedCount,
			total: 15,
		};

		return new DailyCheckResponseDto({
			date: todayStr,
			zones: zoneStatuses,
			stats,
		});
	}

	/**
	 * 점수 획득 처리 (트랜잭션)
	 */
	async acquireScore(
		userId: string,
		dto: AcquireScoreDto,
	): Promise<AcquireScoreResponseDto> {
		// 1. 오늘 날짜 계산
		const today = new Date();
		today.setHours(0, 0, 0, 0);

		// 2. 오늘의 WalkCompletion 조회
		const walkCompletion =
			await this.walkCompletionRepository.findByUserZoneAndDate(
				userId,
				dto.zoneId,
				today,
			);

		if (!walkCompletion) {
			throw new NotFoundException(
				"오늘 해당 구역의 산책 기록을 찾을 수 없습니다. 먼저 산책을 완료해주세요.",
			);
		}

		// 3. 중복 체크 (이미 점수 획득했는지)
		const existing =
			await this.scoreAcquisitionRepository.findByWalkCompletionId(
				walkCompletion.id,
			);

		if (existing) {
			throw new ConflictException("이미 점수를 획득한 산책입니다.");
		}

		// 3. UserPeriodStatus 조회 (팀 정보)
		let userPeriodStatus =
			await this.userPeriodStatusRepository.findByUserAndPeriod(
				userId,
				walkCompletion.periodId,
			);

		// question: 여기까지 오면 방어로직이 필요할까?
		if (!userPeriodStatus) {
			userPeriodStatus = await this.conquestService.assignTeamToNewUser(
				userId,
				walkCompletion.periodId,
			);
		}

		const points = 1;

		// 4. 트랜잭션 시작
		await this.dataSource.transaction(async (manager) => {
			// 4-1. ScoreAcquisition 생성
			await manager.save("ScoreAcquisition", {
				userId,
				periodId: walkCompletion.periodId,
				zoneId: walkCompletion.zoneId,
				walkCompletionId: walkCompletion.id,
				points,
			});

			// 4-2. UserPeriodStatus.totalScore 증가
			await manager.increment(
				"UserPeriodStatus",
				{ userId, periodId: walkCompletion.periodId },
				"totalScore",
				points,
			);

			// 4-3. User.totalScore 증가
			await manager.increment("User", { id: userId }, "totalScore", points);

			// 4-4. ZoneTeamScore UPSERT
			const existing =
				await this.zoneTeamScoreRepository.findByPeriodZoneAndTeam(
					walkCompletion.periodId,
					walkCompletion.zoneId,
					userPeriodStatus.teamId,
				);

			if (existing) {
				await manager.increment(
					"ZoneTeamScore",
					{ id: existing.id },
					"totalScore",
					points,
				);
			} else {
				await manager.save("ZoneTeamScore", {
					periodId: walkCompletion.periodId,
					zoneId: walkCompletion.zoneId,
					teamId: userPeriodStatus.teamId,
					totalScore: points,
				});
			}
		});

		// 5. DailyZoneCheck 업데이트 (is_score_acquired = true)
		await this.dailyZoneCheckRepository.updateScoreAcquired(
			userId,
			walkCompletion.zoneId,
			walkCompletion.completionDate,
		);

		// 6. 이벤트 발행 (비동기 - 트랜잭션 외부)
		this.eventEmitter.emit("score.acquired", {
			userId,
			periodId: walkCompletion.periodId,
			zoneId: walkCompletion.zoneId,
			teamId: userPeriodStatus.teamId,
			walkCompletionId: walkCompletion.id,
		});

		// 7. 최신 UserPeriodStatus 조회 (업데이트된 점수 반영)
		const updatedStatus =
			await this.userPeriodStatusRepository.findByUserAndPeriod(
				userId,
				walkCompletion.periodId,
			);

		return new AcquireScoreResponseDto({
			points,
			totalScore: updatedStatus?.totalScore || 0,
			rankInTeam: updatedStatus?.rankInTeam,
			message: "점수를 획득했습니다!",
		});
	}
}

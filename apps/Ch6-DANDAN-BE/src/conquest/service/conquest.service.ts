import { PaginationResponseDto } from "@common/dto";
import {
	getKSTThisWeekMonday,
	getKSTThisWeekSunday,
	getKSTTodayStart,
	getKSTTomorrowStart,
	getKSTWeekOfMonth,
} from "@common/util/kst-date.util";
import {
	BadRequestException,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import { StorageService } from "@storage/service/storage.service";
import { UserRepository } from "@user/repository/user.repository";
import { ZoneService } from "@zone/service/zone.service";
import { ScoreAcquisitionRepository } from "@/score/repository/score-acquisition.repository";
import {
	CurrentWeekHistoryDto,
	HistoryResponseDto,
	MainMapViewResponseDto,
	MyMapResponseDto,
	MyRankResponseDto,
	PastWeekHistoryDto,
	PeriodResultResponseDto,
	RankingEntryDto,
	SimpleZoneStatusDto,
	TeamScoreDto,
	TeamStatsResponseDto,
	TeamsRankingDto,
	TopContributorDto,
	UploadMapResponseDto,
	WinningTeamDto,
	ZoneDetailResponseDto,
	ZoneStatusDto,
} from "../dto";
import { ConquestPeriod } from "../entity/conquest-period.entity";
import { Team } from "../entity/team.entity";
import { UserPeriodStatus } from "../entity/user-period-status.entity";
import { ConquestPeriodRepository } from "../repository/conquest-period.repository";
import { PeriodUserMapRepository } from "../repository/period-user-map.repository";
import { RankSnapshotRepository } from "../repository/rank-snapshot.repository";
import { TeamRepository } from "../repository/team.repository";
import { UserPeriodStatusRepository } from "../repository/user-period-status.repository";
import { ZoneConquestStatusRepository } from "../repository/zone-conquest-status.repository";
import { ZoneTeamScoreRepository } from "../repository/zone-team-score.repository";

/**
 * 정복전 비즈니스 로직 서비스
 */
@Injectable()
export class ConquestService {
	constructor(
		private readonly conquestPeriodRepository: ConquestPeriodRepository,
		readonly teamRepository: TeamRepository,
		private readonly userPeriodStatusRepository: UserPeriodStatusRepository,
		private readonly zoneConquestStatusRepository: ZoneConquestStatusRepository,
		private readonly zoneTeamScoreRepository: ZoneTeamScoreRepository,
		private readonly rankSnapshotRepository: RankSnapshotRepository,
		private readonly periodUserMapRepository: PeriodUserMapRepository,
		private readonly userRepository: UserRepository,
		private readonly zoneService: ZoneService,
		private readonly storageService: StorageService,
		private readonly scoreAcquisitionRepository: ScoreAcquisitionRepository,
	) {}

	/**
	 * 현재 진행 중인 정복전 기간 조회
	 */
	async getCurrentPeriod(): Promise<ConquestPeriod> {
		const currentPeriod =
			await this.conquestPeriodRepository.findActivePeriod();

		if (!currentPeriod) {
			throw new NotFoundException(
				"현재 진행 중인 정복전 기간을 찾을 수 없습니다.",
			);
		}

		return currentPeriod;
	}

	/**
	 * 가장 최근에 완료된 정복전 기간 조회
	 */
	async getLatestCompletedPeriod(): Promise<ConquestPeriod> {
		const latestCompletedPeriod =
			await this.conquestPeriodRepository.findLatestCompletedPeriod();

		if (!latestCompletedPeriod) {
			throw new NotFoundException("완료된 정복전 기간을 찾을 수 없습니다.");
		}

		return latestCompletedPeriod;
	}

	/**
	 * 전체 팀 목록 조회
	 */
	async getAllTeams(): Promise<Team[]> {
		return await this.teamRepository.findAllTeams();
	}

	/**
	 * 팀 존재 유무 확인
	 */
	async isTeamExist(teamId: string): Promise<boolean> {
		return (await this.teamRepository.findOneById(teamId)) !== null;
	}

	/**
	 * 팀 이름으로 팀 조회
	 * @param teamName - 팀 이름 (예: "백팀", "청팀")
	 * @returns 팀 정보
	 * @throws NotFoundException - 존재하지 않는 팀
	 */
	async getTeamByName(teamName: string): Promise<Team> {
		const team = await this.teamRepository.findByTeamName(teamName);
		if (!team) {
			throw new NotFoundException(`존재하지 않는 팀입니다: ${teamName}`);
		}
		return team;
	}

	/**
	 * 사용자의 특정 기간 상태 조회 (팀 배정 정보 포함)
	 */
	async getUserPeriodStatus(
		userId: string,
		periodId: string,
	): Promise<UserPeriodStatus> {
		const userPeriodStatus =
			await this.userPeriodStatusRepository.findByUserAndPeriod(
				userId,
				periodId,
			);

		if (!userPeriodStatus) {
			throw new NotFoundException(
				"해당 사용자의 정복전 기간 정보를 찾을 수 없습니다.",
			);
		}

		return userPeriodStatus;
	}

	/**
	 * 해당 게임주기에서 유저를 팀에 배정
	 */
	async assignTeamToUserInPeriod(
		userId: string,
		teamId: string,
		periodId: string,
	): Promise<UserPeriodStatus> {
		// note: 보수적인 코드임. 컨트롤러 단에서 확인하는 로직을 무조건 거쳐야 안전함.
		// const team = await this.teamRepository.findOneById(teamId);
		return await this.userPeriodStatusRepository.create({
			userId,
			periodId,
			teamId: teamId,
			totalScore: 0,
		});
	}

	/**
	 * 전체 구역의 정복 상태 조회 (지도 렌더링용)
	 * - Redis 캐싱 적용 (TTL: 1분)
	 */
	async getZonesConquestStatus(periodId: string): Promise<ZoneStatusDto[]> {
		// 1. 캐시 조회
		// const cached =
		// 	await this.cacheService.getZoneStatus<ZoneStatusDto[]>(periodId);
		// if (cached) {
		// 	return cached;
		// }

		// 2. 모든 구역 조회
		const allZones = await this.zoneService.getAllZones();

		// 3. 모든 팀 조회 (점수 없는 팀도 표시하기 위해)
		const allTeams = await this.teamRepository.findAllTeams();

		// 4. 구역별 정복 상태 조회
		const conquestStatuses =
			await this.zoneConquestStatusRepository.findAllByPeriod(periodId);

		// 5. 모든 구역의 팀 점수 조회 (전체 구역)
		const zoneTeamScores =
			await this.zoneTeamScoreRepository.findAllZoneScoresByPeriod(periodId);

		// 6. Map으로 변환 (zone_id -> conquest status)
		const statusMap = new Map<number, (typeof conquestStatuses)[0]>();
		for (const status of conquestStatuses) {
			statusMap.set(status.zoneId, status);
		}

		// 7. Map으로 변환 (zone_id -> team_id -> score)
		const scoresMap = new Map<number, Map<string, number>>();
		for (const score of zoneTeamScores) {
			if (!scoresMap.has(score.zoneId)) {
				scoresMap.set(score.zoneId, new Map());
			}
			scoresMap.get(score.zoneId)?.set(score.teamId, score.totalScore);
		}

		// 8. 응답 데이터 구성
		const zoneStatuses: ZoneStatusDto[] = allZones.map((zone) => {
			const status = statusMap.get(zone.id);
			const zoneScoreMap = scoresMap.get(zone.id) || new Map();

			// 모든 팀에 대한 DTO 생성 (점수 없으면 0)
			const teamScoreDtos: TeamScoreDto[] = allTeams.map((team) => ({
				teamId: team.id,
				teamName: team.teamName,
				totalScore: zoneScoreMap.get(team.id) || 0,
			}));

			// 팀 이름 오름차순 정렬 (일관된 순서 보장)
			teamScoreDtos.sort((a, b) => a.teamName.localeCompare(b.teamName));

			return {
				zoneId: zone.id,
				zoneName: zone.zoneName,
				leadingTeamId: status?.leadingTeamId || null,
				leadingTeamName: status?.leadingTeam?.teamName || null,
				teamScores: teamScoreDtos,
			};
		});

		// 8. 캐시 저장
		// await this.cacheService.setZoneStatus(periodId, zoneStatuses);

		return zoneStatuses;
	}

	/**
	 * 전체 구역 정복 상태 조회 (간소화 버전)
	 * - 지도 렌더링을 위한 최소 데이터만 반환
	 * - 팀 점수 정보 없이 구역 ID와 선두 팀 이름만 포함
	 * - 성능 최적화: 불필요한 팀/점수 조회 제거
	 */
	async getSimpleZonesConquestStatus(
		periodId: string,
	): Promise<SimpleZoneStatusDto[]> {
		// 1. 모든 구역 조회
		const allZones = await this.zoneService.getAllZones();

		// 2. 구역별 정복 상태 조회
		const conquestStatuses =
			await this.zoneConquestStatusRepository.findAllByPeriod(periodId);

		// 3. Map으로 변환 (zone_id -> conquest status)
		const statusMap = new Map<number, (typeof conquestStatuses)[0]>();
		for (const status of conquestStatuses) {
			statusMap.set(status.zoneId, status);
		}

		// 4. 간소화된 응답 데이터 구성
		const simpleStatuses: SimpleZoneStatusDto[] = allZones.map((zone) => {
			const status = statusMap.get(zone.id);

			return {
				zoneId: zone.id,
				leadingTeamName: status?.leadingTeam?.teamName || null,
			};
		});

		return simpleStatuses;
	}

	/**
	 * 특정 구역의 상세 정복 상태 조회
	 * - Redis 캐싱 적용 (TTL: 1분)
	 */
	async getZoneConquestDetail(
		periodId: string,
		zoneId: number,
	): Promise<ZoneDetailResponseDto> {
		// 1. 캐시 조회
		// const cached = await this.cacheService.getZoneDetail<ZoneDetailResponseDto>(
		// 	periodId,
		// 	zoneId,
		// );
		// if (cached) {
		// 	return cached;
		// }

		// 2. 구역 정보 조회
		const zone = await this.zoneService.getZoneById(zoneId);

		// 3. 구역 정복 상태 조회
		const conquestStatus =
			await this.zoneConquestStatusRepository.findByPeriodAndZone(
				periodId,
				zoneId,
			);

		// 4. 모든 팀 목록 조회
		const allTeams = await this.teamRepository.findAllTeams();

		// 5. 특정 구역의 팀 점수 조회 (점수가 있는 팀만)
		const teamScores =
			await this.zoneTeamScoreRepository.findZoneScoresByPeriod(
				periodId,
				zoneId,
			);

		// 6. 점수 맵 생성 (빠른 조회를 위해)
		const scoreMap = new Map<string, number>();
		for (const score of teamScores) {
			scoreMap.set(score.teamId, score.totalScore);
		}

		// 7. 모든 팀에 대한 DTO 생성 (점수 없으면 0)
		const teamScoreDtos: TeamScoreDto[] = allTeams.map((team) => ({
			teamId: team.id,
			teamName: team.teamName,
			totalScore: scoreMap.get(team.id) || 0,
		}));

		// 8. 팀 이름 오름차순 정렬 (일관된 순서 보장)
		teamScoreDtos.sort((a, b) => a.teamName.localeCompare(b.teamName));

		// 9. 응답 DTO 생성
		const result: ZoneDetailResponseDto = {
			zoneId: zone.id,
			zoneName: zone.zoneName,
			distanceKm: zone.distanceKm,
			leadingTeamId: conquestStatus?.leadingTeamId || null,
			leadingTeamName: conquestStatus?.leadingTeam?.teamName || null,
			teamScores: teamScoreDtos,
		};

		// 10. 캐시 저장
		// await this.cacheService.setZoneDetail(periodId, zoneId, result);

		return result;
	}

	// todo: 자기 랭킹 중심으로 조회할 수 있는 랭킹 조회 API 고려하기

	/**
	 * 내 팀 랭킹 조회 (로그인한 유저의 팀 자동 감지) - 페이지네이션 지원
	 * - Redis 캐싱 적용 (TTL: 5분, 페이지별로 캐시)
	 */
	async getMyTeamRanking(
		userId: string,
		periodId?: string,
		page = 1,
		limit = 40,
	): Promise<PaginationResponseDto<RankingEntryDto>> {
		// 1. Period 조회 (periodId 생략 시 현재 활성 기간)
		let period: ConquestPeriod;
		if (periodId) {
			const foundPeriod =
				await this.conquestPeriodRepository.findById(periodId);
			if (!foundPeriod) {
				throw new NotFoundException("정복전 기간을 찾을 수 없습니다.");
			}
			period = foundPeriod;
		} else {
			period = await this.getCurrentPeriod();
		}

		// 2. 유저의 팀 정보 조회 (UserPeriodStatus에서)
		const userStatus =
			await this.userPeriodStatusRepository.findByUserAndPeriod(
				userId,
				period.id,
			);

		if (!userStatus) {
			throw new NotFoundException(
				"현재 기간에 팀 배정 정보가 없습니다. 관리자에게 문의해주세요.",
			);
		}

		const teamId = userStatus.teamId;

		// 3. 캐시 조회 (페이지별로 캐시)
		// const cached = await this.cacheService.get<
		// 	PaginationResponseDto<RankingEntryDto>
		// >("team-ranking", period.id, teamId, `page:${page}`, `limit:${limit}`);
		// if (cached) {
		// 	return cached;
		// }

		// 4. Offset 계산
		const offset = (page - 1) * limit;

		// 5. 팀 랭킹 조회 (페이지네이션)
		const userStatuses = await this.userPeriodStatusRepository.findTeamRanking(
			period.id,
			teamId,
			limit,
			offset,
		);

		// 6. 전체 팀원 수 조회
		const total = await this.userPeriodStatusRepository.countByTeam(
			period.id,
			teamId,
		);

		// 7. RankingEntryDto 변환 (실제 순위는 offset 기준)
		const rankings: RankingEntryDto[] = this.getRankingEntryDto(
			userStatuses,
			offset,
		);

		// 8. 페이지네이션 메타데이터 계산
		const totalPages = Math.ceil(total / limit);
		const hasNext = page < totalPages;
		const hasPrev = page > 1;

		// 9. 응답 DTO 생성
		const result: PaginationResponseDto<RankingEntryDto> = {
			data: rankings,
			total,
			page,
			limit,
			totalPages,
			hasNext,
			hasPrev,
		};

		// 10. 캐시 저장 (5분)
		// await this.cacheService.set(
		// 	"team-ranking",
		// 	result,
		// 	period.id,
		// 	teamId,
		// 	`page:${page}`,
		// 	`limit:${limit}`,
		// );

		return result;
	}

	/**
	 * 전체 랭킹 조회 - 페이지네이션 지원
	 * - Redis 캐싱 적용 (TTL: 5분, 페이지별로 캐시)
	 */
	async getOverallRanking(
		periodId: string,
		page = 1,
		limit = 40,
	): Promise<PaginationResponseDto<RankingEntryDto>> {
		// 1. 캐시 조회 (페이지별로 캐시)
		// const cached = await this.cacheService.get<
		// 	PaginationResponseDto<RankingEntryDto>
		// >("overall-ranking", periodId, `page:${page}`, `limit:${limit}`);
		// if (cached) {
		// 	return cached;
		// }

		// 2. Offset 계산
		const offset = (page - 1) * limit;

		// 3. 전체 랭킹 조회 (페이지네이션)
		const userStatuses =
			await this.userPeriodStatusRepository.findOverallRanking(
				periodId,
				limit,
				offset,
			);

		// 4. 전체 사용자 수 조회
		const total = await this.userPeriodStatusRepository.countByPeriod(periodId);

		// 5. RankingEntryDto 변환 (실제 순위는 offset 기준)
		const rankings: RankingEntryDto[] = this.getRankingEntryDto(
			userStatuses,
			offset,
		);

		// 6. 페이지네이션 메타데이터 계산
		const totalPages = Math.ceil(total / limit);
		const hasNext = page < totalPages;
		const hasPrev = page > 1;

		// 7. 응답 DTO 생성
		const result: PaginationResponseDto<RankingEntryDto> = {
			data: rankings,
			total,
			page,
			limit,
			totalPages,
			hasNext,
			hasPrev,
		};

		// 8. 캐시 저장 (5분)
		// await this.cacheService.set(
		// 	"overall-ranking",
		// 	result,
		// 	periodId,
		// 	`page:${page}`,
		// 	`limit:${limit}`,
		// );

		return result;
	}

	/**
	 * 팀 간 랭킹 조회 (점령 구역 수 기준)
	 * - 각 구역의 선두 팀을 기준으로 팀별 점령 구역 수 집계
	 * - 점령 구역 수 내림차순 정렬
	 * - Redis 캐싱 적용 (TTL: 5분)
	 */
	async getTeamsRanking(periodId: string): Promise<TeamsRankingDto[]> {
		// 1. 캐시 조회
		// const cached =
		// 	await this.cacheService.getTeamsRanking<TeamsRankingDto[]>(periodId);
		// if (cached) {
		// 	return cached;
		// }

		// 2. 모든 팀 조회
		const allTeams = await this.teamRepository.findAllTeams();

		// 3. 현재 기간의 모든 구역 정복 상태 조회 (leadingTeam relation 포함)
		const zoneStatuses =
			await this.zoneConquestStatusRepository.findAllByPeriod(periodId);

		// 4. 팀별 점령 구역 수 집계
		const teamConquestCount = new Map<
			string,
			{
				teamId: string;
				teamName: string;
				teamColor: string;
				conqueredZones: number;
			}
		>();

		// 모든 팀을 0으로 초기화
		for (const team of allTeams) {
			teamConquestCount.set(team.id, {
				teamId: team.id,
				teamName: team.teamName,
				teamColor: team.teamColor,
				conqueredZones: 0,
			});
		}

		// 선두 팀이 있는 구역만 카운트
		for (const status of zoneStatuses) {
			if (status.leadingTeamId && status.leadingTeam) {
				const existing = teamConquestCount.get(status.leadingTeamId);
				if (existing) {
					existing.conqueredZones += 1;
				}
			}
		}

		// 5. 내림차순 정렬 및 rank 부여
		const sortedTeams = Array.from(teamConquestCount.values()).sort(
			(a, b) => b.conqueredZones - a.conqueredZones,
		);

		// 6. TeamsRankingDto 배열 생성 (rank 부여)
		const rankings: TeamsRankingDto[] = sortedTeams.map((team, index) => ({
			teamId: team.teamId,
			teamName: team.teamName,
			teamColor: team.teamColor,
			conqueredZones: team.conqueredZones,
			rank: index + 1,
		}));

		// 7. 캐시 저장 (5분)
		// await this.cacheService.setTeamsRanking(periodId, rankings);

		return rankings;
	}

	/**
	 * 내 순위 조회
	 * - Redis 캐싱 적용 (TTL: 1분)
	 */
	async getMyRank(
		userId: string,
		periodId: string,
	): Promise<MyRankResponseDto> {
		// 1. 캐시 조회
		// const cached = await this.cacheService.getMyRank<MyRankResponseDto>(
		// 	periodId,
		// 	userId,
		// );
		// if (cached) {
		// 	return cached;
		// }

		// 2. 사용자 정복전 상태 조회 (팀 배정 정보 포함)
		const userStatus = await this.getUserPeriodStatus(userId, periodId);

		// 3. SQL COUNT를 사용하여 순위 계산 (병렬 실행으로 성능 최적화)
		// - 기존: 1000명 조회 + findIndex() → O(N) 메모리 연산
		// - 개선: SQL COUNT 쿼리 → O(log N) 인덱스 스캔
		const [rankInTeam, rankOverall] = await Promise.all([
			this.userPeriodStatusRepository.calculateTeamRank(
				userId,
				periodId,
				userStatus.teamId,
			),
			this.userPeriodStatusRepository.calculateOverallRank(userId, periodId),
		]);

		// 4. 응답 DTO 생성
		const result = new MyRankResponseDto({
			periodId,
			userId: userStatus.userId,
			userName: userStatus.user?.name || "",
			profileUrl: userStatus.user?.profileUrl || null,
			totalScore: userStatus.totalScore,
			rankInTeam,
			rankOverall,
			teamId: userStatus.teamId,
			teamName: userStatus.team?.teamName || "",
			teamColor: userStatus.team?.teamColor || "",
		});

		// 5. 캐시 저장
		// await this.cacheService.setMyRank(periodId, userId, result);

		return result;
	}

	/**
	 * 사용자 정복전 히스토리 조회 (페이지네이션)
	 */
	async getUserConquestHistory(
		userId: string,
		page = 1,
		limit = 10,
	): Promise<HistoryResponseDto> {
		// 1. 현재 진행 중인 주차 정보 조회
		let currentWeek: CurrentWeekHistoryDto | null = null;
		let currentPeriod: ConquestPeriod | null = null;
		try {
			currentPeriod = await this.getCurrentPeriod();
			const userPeriodStatus =
				await this.userPeriodStatusRepository.findByUserAndPeriod(
					userId,
					currentPeriod.id,
				);

			if (userPeriodStatus) {
				const myRank = await this.getMyRank(userId, currentPeriod.id);

				// totalDistanceKm은 배치 쿼리 후 추가
				currentWeek = {
					periodId: currentPeriod.id,
					userWeekScore: userPeriodStatus.totalScore,
					ranking: myRank.rankInTeam,
					totalDistanceKm: 0, // 임시값, 배치 쿼리 후 업데이트
					weekIndex: currentPeriod.weekIndex,
					startDate: currentPeriod.startDate.toISOString(),
					endDate: currentPeriod.endDate.toISOString(),
					userTeam: myRank.teamName,
				};
			}
		} catch (_error) {
			// 현재 진행 중인 기간이 없으면 null
			currentWeek = null;
		}

		// 2. 과거 주차 히스토리 조회 (페이지네이션)
		const offset = (page - 1) * limit;
		const [rankSnapshots, total] =
			await this.rankSnapshotRepository.findUserHistoryPaginated(
				userId,
				limit,
				offset,
			);

		// 3. 모든 periodId 수집 (배치 거리 조회용)
		const periodIds: string[] = [];
		if (currentPeriod) {
			periodIds.push(currentPeriod.id);
		}
		const pastPeriodIds = rankSnapshots
			.map((s) => s.periodId)
			.filter((id): id is string => id !== null && id !== undefined);
		periodIds.push(...pastPeriodIds);

		// 4. 배치 쿼리: 모든 주기의 총 산책 거리 조회
		const distanceMap =
			await this.scoreAcquisitionRepository.getTotalDistanceByUserAndPeriods(
				userId,
				periodIds,
			);

		// 5. currentWeek에 총 거리 추가
		if (currentWeek && currentPeriod) {
			currentWeek.totalDistanceKm = distanceMap.get(currentPeriod.id) || 0;
		}

		// 6. PastWeekHistoryDto 변환 (총 거리 포함)
		const pastWeeksData: PastWeekHistoryDto[] = rankSnapshots.map(
			(snapshot) => ({
				periodId: snapshot.periodId,
				weekScore: snapshot.finalScore,
				rank: snapshot.rankInTeam,
				totalDistanceKm: distanceMap.get(snapshot.periodId) || 0,
				weekIndex: snapshot.period?.weekIndex || 0,
				startDate: snapshot.period?.startDate?.toISOString() || "",
				endDate: snapshot.period?.endDate?.toISOString() || "",
				teamAtPeriod: snapshot.team?.teamName || "",
				mapImageUrl: (snapshot as any).periodUserMap?.mapImageUrl || null,
			}),
		);

		// 7. 페이지네이션 메타데이터 계산
		const totalPages = Math.ceil(total / limit);
		const hasNext = page < totalPages;
		const hasPrev = page > 1;

		const pastWeeks = new PaginationResponseDto<PastWeekHistoryDto>();
		pastWeeks.data = pastWeeksData;
		pastWeeks.total = total;
		pastWeeks.page = page;
		pastWeeks.limit = limit;
		pastWeeks.totalPages = totalPages;
		pastWeeks.hasNext = hasNext;
		pastWeeks.hasPrev = hasPrev;

		// 8. 응답 DTO 반환
		return new HistoryResponseDto({
			currentWeek,
			pastWeeks,
		});
	}

	/**
	 * 내 정복 지도 조회
	 */
	async getMyMap(userId: string, periodId: string): Promise<MyMapResponseDto> {
		// 1. PeriodUserMap 조회
		const periodUserMap =
			await this.periodUserMapRepository.findByPeriodAndUser(periodId, userId);

		if (!periodUserMap) {
			throw new NotFoundException(
				"해당 기간의 지도 이미지를 찾을 수 없습니다.",
			);
		}

		// 2. Period 정보 조회 (weekIndex 필요)
		const period = await this.conquestPeriodRepository.findById(periodId);
		if (!period) {
			throw new NotFoundException("정복전 기간을 찾을 수 없습니다.");
		}

		// 3. MyMapResponseDto 반환
		return new MyMapResponseDto({
			periodId: periodUserMap.periodId,
			weekIndex: period.weekIndex,
			mapImageUrl: periodUserMap.mapImageUrl,
			mapImageKey: periodUserMap.mapImageKey,
			createdAt: periodUserMap.createdAt.toISOString(),
		});
	}

	/**
	 * 내 정복 지도 업로드
	 * - 주기 종료 후 사용자가 자신의 지도 이미지를 업로드
	 * - 기존 지도가 있으면 삭제 후 새로 업로드
	 */
	async uploadMyMap(
		userId: string,
		periodId: string,
		file: Express.Multer.File,
	): Promise<UploadMapResponseDto> {
		// 1. Period 조회 및 검증
		const period = await this.conquestPeriodRepository.findById(periodId);
		if (!period) {
			throw new NotFoundException("정복전 기간을 찾을 수 없습니다.");
		}

		// 2. 사용자의 해당 주기 참여 여부 확인
		const userStatus =
			await this.userPeriodStatusRepository.findByUserAndPeriod(
				userId,
				periodId,
			);
		if (!userStatus) {
			throw new BadRequestException("해당 주기에 참여하지 않은 사용자입니다.");
		}

		// 3. 기존 지도 확인 및 삭제
		const existingMap = await this.periodUserMapRepository.findByPeriodAndUser(
			periodId,
			userId,
		);

		if (existingMap) {
			// 기존 이미지 파일 삭제
			await this.storageService.deleteFile(existingMap.mapImageKey);
			// 기존 레코드 삭제
			await this.periodUserMapRepository.delete(existingMap.id);
		}

		// 4. 새 이미지 업로드
		const uploadResult = await this.storageService.uploadFile(
			file,
			`maps/${periodId}/`,
		);

		// 5. period_user_map 레코드 생성
		const periodUserMap = await this.periodUserMapRepository.create({
			periodId,
			userId,
			mapImageUrl: uploadResult.url,
			mapImageKey: uploadResult.key,
		});

		// 6. 응답 DTO 반환
		return new UploadMapResponseDto({
			periodId: periodUserMap.periodId,
			weekIndex: period.weekIndex,
			mapImageUrl: periodUserMap.mapImageUrl,
			mapImageKey: periodUserMap.mapImageKey,
			createdAt: periodUserMap.createdAt.toISOString(),
		});
	}

	/**
	 * 팀 통계 조회
	 * - Redis 캐싱 적용 (TTL: 5분)
	 * - SQL 집계 함수 사용으로 성능 최적화 (50-500배 향상)
	 */
	async getTeamStats(
		periodId: string,
		teamId: string,
	): Promise<TeamStatsResponseDto> {
		// 1. 캐시 조회
		// const cached = await this.cacheService.getTeamStats<TeamStatsResponseDto>(
		// 	periodId,
		// 	teamId,
		// );
		// if (cached) {
		// 	return cached;
		// }

		// 2. Team 정보 조회
		const team = await this.teamRepository.findOneById(teamId);

		// 3. SQL 집계로 팀 통계 계산 (단일 쿼리)
		// - 기존: 10000명 조회 + reduce() → O(N) 메모리 연산
		// - 개선: SQL COUNT/SUM/AVG → 단일 집계 쿼리
		const stats = await this.userPeriodStatusRepository.getTeamAggregateStats(
			periodId,
			teamId,
		);

		// 4. 팀이 선두인 구역 수 조회 (leading)
		const leadingZones =
			await this.zoneConquestStatusRepository.findByLeadingTeam(
				periodId,
				teamId,
			);
		const zonesLeading = leadingZones.length;

		// 5. 응답 DTO 생성
		const result = new TeamStatsResponseDto({
			periodId,
			teamId,
			teamName: team.teamName,
			teamColor: team.teamColor,
			totalMembers: stats.totalMembers,
			totalScore: stats.totalScore,
			averageScore: stats.averageScore,
			zonesConquered: zonesLeading, // MVP: leading = conquered
			zonesLeading,
		});

		// 6. 캐시 저장
		// await this.cacheService.setTeamStats(periodId, teamId, result);

		return result;
	}

	/**
	 * 정복전 기간 종료 및 승자 결정
	 * - 매주 월요일 00:00 실행
	 * - 각 구역의 leading team을 기준으로 점령 수 계산
	 * - 가장 많은 구역을 점령한 팀이 승리
	 */
	// TODO: 여기에서 제대로 집계를 하는지 확인할 필요가 있음
	async completePeriod(periodId: string): Promise<void> {
		// 1. Period 조회
		const period = await this.conquestPeriodRepository.findById(periodId);
		if (!period) {
			throw new NotFoundException("정복전 기간을 찾을 수 없습니다.");
		}

		// 2. 구역 정복 상태 조회
		const zoneStatuses =
			await this.zoneConquestStatusRepository.findAllByPeriod(periodId);

		// 3. 팀별 점령 구역 수 계산
		const teamConquestCount = new Map<string, number>();

		for (const status of zoneStatuses) {
			if (status.leadingTeamId) {
				const count = teamConquestCount.get(status.leadingTeamId) || 0;
				teamConquestCount.set(status.leadingTeamId, count + 1);
			}
		}

		// 4. 승리 팀 결정 (가장 많은 구역을 점령한 팀)
		let winningTeamId: string | null = null;
		let maxConquests = 0;

		for (const [teamId, count] of teamConquestCount.entries()) {
			if (count > maxConquests) {
				maxConquests = count;
				winningTeamId = teamId;
			}
		}

		// 5. Period 업데이트 (status=completed, winningTeamId 설정)
		await this.conquestPeriodRepository.update(periodId, {
			status: "completed" as any,
			winningTeamId,
		});

		// 6. 승리 팀 멤버들의 totalVictoryCount 증가
		if (winningTeamId) {
			const winningMembers =
				await this.userPeriodStatusRepository.findTeamRanking(
					periodId,
					winningTeamId,
					10000, // 전체 조회
				);

			const winningUserIds = winningMembers.map((member) => member.userId);
			await this.userRepository.incrementVictoryCount(winningUserIds);
		}
	}

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// Period Transition Methods (Phase 3.2)
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	/**
	 * 랭킹 스냅샷 생성
	 * - 정복전 종료 시 최종 랭킹 저장
	 * - 히스토리 조회 API에서 사용
	 */
	async createRankSnapshots(periodId: string): Promise<void> {
		// 1. Period 조회 (winning team 정보 필요)
		const period = await this.conquestPeriodRepository.findById(periodId);
		if (!period) {
			throw new NotFoundException("정복전 기간을 찾을 수 없습니다.");
		}

		// 2. 모든 사용자 상태 조회 (전체 랭킹 순)
		const allUserStatuses =
			await this.userPeriodStatusRepository.findAllByPeriod(periodId);

		// 3. 승리 팀이 점령한 구역 수 계산
		let zonesConquered = 0;
		if (period.winningTeamId) {
			const conqueredZones =
				await this.zoneConquestStatusRepository.findByLeadingTeam(
					periodId,
					period.winningTeamId,
				);
			zonesConquered = conqueredZones.length;
		}

		// 4. 팀별로 랭킹 계산 (Map<teamId, UserPeriodStatus[]>)
		const teamMembersMap = new Map<string, typeof allUserStatuses>();
		for (const status of allUserStatuses) {
			const teamId = status.teamId;
			if (!teamMembersMap.has(teamId)) {
				teamMembersMap.set(teamId, []);
			}
			teamMembersMap.get(teamId)?.push(status);
		}

		// 5. 각 팀별로 점수 기준 정렬 (이미 정렬되어 있지만 명시적으로)
		for (const [_teamId, members] of teamMembersMap.entries()) {
			members.sort((a, b) => b.totalScore - a.totalScore);
		}

		// 6. RankSnapshot 데이터 생성
		const snapshots: Partial<any>[] = [];

		for (
			let overallRank = 0;
			overallRank < allUserStatuses.length;
			overallRank++
		) {
			const status = allUserStatuses[overallRank];
			const teamMembers = teamMembersMap.get(status.teamId) || [];
			const rankInTeam =
				teamMembers.findIndex((m) => m.userId === status.userId) + 1;

			snapshots.push({
				periodId,
				userId: status.userId,
				teamId: status.teamId,
				finalScore: status.totalScore,
				rankInTeam,
				rankOverall: overallRank + 1,
				zonesConquered:
					status.teamId === period.winningTeamId ? zonesConquered : 0,
				isTopContributor: overallRank < 15, // 상위 15명
			});
		}

		// 7. 스냅샷 일괄 저장
		if (snapshots.length > 0) {
			await this.rankSnapshotRepository.createMany(snapshots);
		}
	}

	/**
	 * 새로운 정복전 기간 시작
	 * - 이전 기간 종료 후 자동으로 다음 기간 생성
	 * - 매주 월요일 00:00에 새 기간 시작 (스케줄러는 00:01 실행)
	 * - 기간: 월요일 00:00:00.000 ~ 일요일 23:59:59.999
	 * - weekIndex는 해당 월의 주차로 계산 (매월 1주차부터 시작)
	 */
	async startNewPeriod(): Promise<ConquestPeriod> {
		// 1. KST 기준 이번 주 월요일 00:00:00.000 (스케줄러가 KST 월요일 00:01에 실행)
		const startDate = getKSTThisWeekMonday();

		// 2. KST 기준 weekIndex 계산 (해당 월의 몇 주차)
		const weekIndex = getKSTWeekOfMonth(startDate);

		// 3. KST 기준 이번 주 일요일 23:59:59.999
		const endDate = getKSTThisWeekSunday();

		// 4. 새 기간 생성
		return await this.conquestPeriodRepository.create({
			weekIndex,
			startDate,
			endDate,
			status: "active" as any,
		});
	}

	/**
	 * 이전 주기의 팀 배정을 새 주기로 복사
	 * - 기획 변경: 주기마다 팀 재배정하지 않고 기존 팀 유지
	 * - 새 주기에 UserPeriodStatus만 생성 (totalScore=0 초기화)
	 * @param oldPeriodId 이전 주기 ID
	 * @param newPeriodId 새 주기 ID
	 */
	async copyTeamAssignmentsToNewPeriod(
		oldPeriodId: string,
		newPeriodId: string,
	): Promise<void> {
		// 1. 이전 주기의 모든 사용자 팀 배정 조회
		const oldAssignments =
			await this.userPeriodStatusRepository.findAllByPeriod(oldPeriodId);

		if (oldAssignments.length === 0) {
			console.warn(
				`No user assignments found for period ${oldPeriodId}. Skipping team copy.`,
			);
			return;
		}

		// 2. 새 주기에 동일한 팀 배정으로 UserPeriodStatus 생성
		const newAssignments = oldAssignments.map((assignment) => ({
			userId: assignment.userId,
			periodId: newPeriodId,
			teamId: assignment.teamId,
			totalScore: 0, // 새 주기 시작이므로 점수 초기화
		}));

		// 3. 일괄 삽입 (성능 최적화)
		await this.userPeriodStatusRepository.createMany(newAssignments);
	}

	/**
	 * ZoneConquestStatus 동기화 (zone_team_score 기반)
	 * - zone_team_score의 최고 점수 팀을 기준으로 leadingTeamId 업데이트
	 * - 동점인 경우 null로 설정
	 */
	async syncZoneConquestStatus(periodId: string): Promise<void> {
		// 1. 모든 구역 조회
		const allZones = await this.zoneService.getAllZones();

		// 2. 각 구역별로 팀 점수 조회 및 leadingTeam 결정
		for (const zone of allZones) {
			const teamScores =
				await this.zoneTeamScoreRepository.findZoneScoresByPeriod(
					periodId,
					zone.id,
				);

			// 3. 최고 점수 팀 결정
			let leadingTeamId: string | null = null;

			if (teamScores.length > 0) {
				const topScore = teamScores[0].totalScore;
				const topTeams = teamScores.filter((s) => s.totalScore === topScore);

				// 동점이 아닌 경우에만 leadingTeamId 설정
				if (topTeams.length === 1) {
					leadingTeamId = topTeams[0].teamId;
				}
			}

			// 4. ZoneConquestStatus 업데이트 (upsert)
			await this.zoneConquestStatusRepository.upsert({
				periodId,
				zoneId: zone.id,
				leadingTeamId,
			});
		}
	}

	/**
	 * 특정 구역의 정복 상태를 즉시 업데이트 (실시간)
	 * - 점수 획득 시 해당 구역의 leadingTeam만 재계산
	 * - zone_team_score 테이블 기반으로 최고 점수 팀 결정
	 * - 동점인 경우 null로 설정
	 *
	 * @param periodId - 게임 주기 ID
	 * @param zoneId - 구역 ID
	 */
	async updateSingleZoneConquestStatus(
		periodId: string,
		zoneId: number,
	): Promise<void> {
		// 1. 해당 구역의 팀 점수 조회 (점수 내림차순 정렬됨)
		const teamScores =
			await this.zoneTeamScoreRepository.findZoneScoresByPeriod(
				periodId,
				zoneId,
			);

		// 2. 최고 점수 팀 결정
		let leadingTeamId: string | null = null;

		if (teamScores.length > 0) {
			const topScore = teamScores[0].totalScore;
			const topTeams = teamScores.filter((s) => s.totalScore === topScore);

			// 동점이 아닌 경우에만 leadingTeamId 설정
			if (topTeams.length === 1) {
				leadingTeamId = topTeams[0].teamId;
			}
		}

		// 3. ZoneConquestStatus 업데이트 (upsert)
		await this.zoneConquestStatusRepository.upsert({
			periodId,
			zoneId,
			leadingTeamId,
		});
	}

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// Helper Methods
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	/**
	 * 모든 집계 테이블 동기화
	 * - 주기적으로 실행하여 데이터 일관성 보장
	 * - MVP: ZoneConquestStatus만 동기화 (ZoneTeamScore는 이벤트로 실시간 업데이트)
	 */
	async syncAllAggregations(periodId: string): Promise<void> {
		// MVP: zone_conquest_status만 동기화
		// (zone_team_score는 ConquestEventListener를 통해 실시간 업데이트됨)
		await this.syncZoneConquestStatus(periodId);

		// TODO: Phase 4 - score_acquisition에서 zone_team_score 재계산 (선택적)
		// await this.syncZoneTeamScoresFromScoreAcquisition(periodId);
	}

	/**
	 * 게임 주기 결과 조회
	 * - 완료된 주기의 승리 팀, 점령 구역 수, 우승 팀 내 상위 15명 기여자 정보 반환
	 * @param periodId - 조회할 주기 ID
	 * @returns 주기 결과 정보
	 * @throws NotFoundException - 존재하지 않는 주기
	 * @throws BadRequestException - 완료되지 않은 주기
	 */
	async getPeriodResult(periodId: string): Promise<PeriodResultResponseDto> {
		// 1. 주기 조회 및 검증
		const period =
			await this.conquestPeriodRepository.findByIdWithWinningTeam(periodId);

		if (!period) {
			throw new NotFoundException(
				`존재하지 않는 정복전 주기입니다: ${periodId}`,
			);
		}

		if (period.status !== "completed") {
			throw new BadRequestException(
				"완료되지 않은 주기입니다. 주기가 종료된 후 결과를 조회할 수 있습니다.",
			);
		}

		if (!period.winningTeam) {
			throw new NotFoundException(
				"승리 팀 정보를 찾을 수 없습니다. 관리자에게 문의하세요.",
			);
		}

		// 2. 승리 팀이 점령한 구역 수 계산
		const conqueredZones =
			await this.zoneConquestStatusRepository.countByPeriodAndTeam(
				periodId,
				period.winningTeam.id,
			);

		// 3. 우승한 팀 내에서 상위 15명 기여자 조회 (팀 내 순위 기준)
		const topContributorSnapshots =
			await this.rankSnapshotRepository.findTopContributorsByWinningTeam(
				periodId,
				period.winningTeam.id,
			);

		const topContributors: TopContributorDto[] = topContributorSnapshots.map(
			(snapshot) => ({
				profileUrl: snapshot.user.profileUrl,
				rankInTeam: snapshot.rankInTeam,
			}),
		);

		// 4. 승리 팀 DTO 구성
		const winningTeam: WinningTeamDto = {
			teamName: period.winningTeam.teamName,
			teamColor: period.winningTeam.teamColor,
			conqueredZones,
		};

		// 5. 응답 DTO 구성
		return {
			winningTeam,
			topContributors,
		};
	}

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// Aggregation Sync Methods (Phase 3.4)
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	/**
	 * 가장 최근 완료된 게임 주기 결과 조회
	 * - 내부적으로 getLatestCompletedPeriod()와 getPeriodResult()를 재사용
	 * @returns 가장 최근 완료 주기의 결과 정보
	 * @throws NotFoundException - 완료된 주기가 없는 경우
	 */
	async getLatestCompletedPeriodResult(): Promise<PeriodResultResponseDto> {
		const latestCompletedPeriod = await this.getLatestCompletedPeriod();
		return await this.getPeriodResult(latestCompletedPeriod.id);
	}

	/**
	 * 메인 맵뷰 정보 조회
	 * - 현재 진행 중인 정복전의 팀별 점령 상태, 사용자 오늘 점수, 시작/종료 날짜 반환
	 */
	async getMainMapView(userId: string): Promise<MainMapViewResponseDto> {
		// 1. 현재 활성 Period 조회
		const currentPeriod = await this.getCurrentPeriod();

		// 2. 팀별 점령 구역 수 계산 (기존 getTeamsRanking 메서드 활용)
		const teamsRanking = await this.getTeamsRanking(currentPeriod.id);
		const teams = teamsRanking
			.map((t) => ({
				teamName: t.teamName,
				conqueredZones: t.conqueredZones,
			}))
			// Note: 팀명 고정을 위한 정렬 -- 임시방편
			.sort((a, b) =>
				b.teamName.localeCompare(a.teamName, "en", { sensitivity: "base" }),
			);

		// 3. KST 기준 오늘 사용자가 획득한 점수 계산 (score_acquisition 직접 조회)
		const todayStart = getKSTTodayStart();
		const todayEnd = getKSTTomorrowStart();

		const userDailyScore =
			await this.scoreAcquisitionRepository.countByUserPeriodAndDateRange(
				userId,
				currentPeriod.id,
				todayStart,
				todayEnd,
			);

		// 4. 응답 반환
		return new MainMapViewResponseDto({
			teams,
			userDailyScore,
			startDate: currentPeriod.startDate,
			endDate: currentPeriod.endDate,
		});
	}

	/**
	 * 사용자의 구역별 점수 조회
	 * @param userId 사용자 ID
	 * @param periodId 정복전 기간 ID (optional - 미제공 시 현재 기간)
	 * @returns 구역별 점수 목록 (전체 15개 구역 포함, zoneId 순 정렬)
	 */
	async getUserZoneScores(
		userId: string,
		periodId?: string,
	): Promise<{ zoneId: number; totalScore: number }[]> {
		// 1. periodId 처리 (없으면 현재 기간 사용)
		const targetPeriodId = periodId || (await this.getCurrentPeriod()).id;

		// 2. 사용자의 점수 획득 내역 조회
		const scoreAcquisitions =
			await this.scoreAcquisitionRepository.findByUserAndPeriod(
				userId,
				targetPeriodId,
			);

		// 3. zoneId별로 점수 집계
		const zoneScoresMap = new Map<number, number>();
		for (const acquisition of scoreAcquisitions) {
			const currentScore = zoneScoresMap.get(acquisition.zoneId) || 0;
			zoneScoresMap.set(acquisition.zoneId, currentScore + acquisition.points);
		}

		// 4. 전체 구역 정보 조회 (15개 구역)
		const allZones = await this.zoneService.getAllZones();

		// 5. 전체 구역에 대해 점수 매핑 (0점 구역 포함)
		const zoneScores = allZones.map((zone) => ({
			zoneId: zone.id,
			totalScore: zoneScoresMap.get(zone.id) || 0,
		}));

		// 6. zoneId 순으로 정렬
		zoneScores.sort((a, b) => a.zoneId - b.zoneId);

		return zoneScores;
	}

	private getRankingEntryDto(ups: UserPeriodStatus[], offset: number) {
		return ups.map((status, index) => ({
			id: status.userId,
			userName: status.user?.name || "",
			userImage: status.user?.profileUrl || null,
			userWeekScore: status.totalScore,
			ranking: offset + index + 1,
			userTeam: status.team?.teamName || "",
			backgroundColor: status.team?.teamColor || "",
			belonging: status.user?.belonging || "",
		}));
	}
}

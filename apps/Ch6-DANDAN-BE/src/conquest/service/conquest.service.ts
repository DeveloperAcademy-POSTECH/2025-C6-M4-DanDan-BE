import { Injectable, NotFoundException } from "@nestjs/common";
import { ZoneService } from "@zone/service/zone.service";
import { TeamScoreDto, ZoneStatusDto } from "../dto";
import { ConquestPeriod } from "../entity/conquest-period.entity";
import { Team } from "../entity/team.entity";
import { UserPeriodStatus } from "../entity/user-period-status.entity";
import { ConquestPeriodRepository } from "../repository/conquest-period.repository";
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
		readonly _teamRepository: TeamRepository,
		private readonly userPeriodStatusRepository: UserPeriodStatusRepository,
		private readonly zoneConquestStatusRepository: ZoneConquestStatusRepository,
		private readonly zoneTeamScoreRepository: ZoneTeamScoreRepository,
		private readonly zoneService: ZoneService,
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
	 * 전체 팀 목록 조회
	 */
	async getAllTeams(): Promise<Team[]> {
		return await this._teamRepository.findAllTeams();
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
	 * 신규 사용자에게 팀 배정 (인원 균형 유지)
	 */
	async assignTeamToNewUser(
		userId: string,
		periodId: string,
	): Promise<UserPeriodStatus> {
		// 1. 모든 팀 조회
		const teams = await this._teamRepository.findAllTeams();

		if (teams.length === 0) {
			throw new NotFoundException("배정 가능한 팀이 없습니다.");
		}

		// 2. 각 팀의 현재 인원 수 조회
		const teamCounts =
			await this.userPeriodStatusRepository.getTeamMemberCounts(periodId);

		// 3. Map으로 변환 (팀별 인원수)
		const countMap = new Map<string, number>();
		for (const tc of teamCounts) {
			countMap.set(tc.teamId, Number(tc.count));
		}

		// 4. 모든 팀에 인원수 초기화 (없으면 0)
		for (const team of teams) {
			if (!countMap.has(team.id)) {
				countMap.set(team.id, 0);
			}
		}

		// 5. 가장 인원 적은 팀 찾기
		let minTeamId = teams[0].id;
		let minCount = countMap.get(minTeamId) || 0;

		for (const team of teams) {
			const count = countMap.get(team.id) || 0;
			if (count < minCount) {
				minCount = count;
				minTeamId = team.id;
			}
		}

		// 6. UserPeriodStatus 생성
		return await this.userPeriodStatusRepository.create({
			userId,
			periodId,
			teamId: minTeamId,
			totalScore: 0,
		});
	}

	/**
	 * 전체 구역의 정복 상태 조회 (지도 렌더링용)
	 */
	async getZonesConquestStatus(periodId: string): Promise<ZoneStatusDto[]> {
		// 1. 모든 구역 조회
		const allZones = await this.zoneService.getAllZones();

		// 2. 구역별 정복 상태 조회
		const conquestStatuses =
			await this.zoneConquestStatusRepository.findAllByPeriod(periodId);

		// 3. 모든 구역의 팀 점수 조회 (전체 구역)
		const zoneTeamScores =
			await this.zoneTeamScoreRepository.findAllZoneScoresByPeriod(periodId);

		// 4. Map으로 변환 (zone_id -> conquest status)
		const statusMap = new Map<number, (typeof conquestStatuses)[0]>();
		for (const status of conquestStatuses) {
			statusMap.set(status.zoneId, status);
		}

		// 5. Map으로 변환 (zone_id -> team scores)
		const scoresMap = new Map<number, typeof zoneTeamScores>();
		for (const score of zoneTeamScores) {
			if (!scoresMap.has(score.zoneId)) {
				scoresMap.set(score.zoneId, []);
			}
			scoresMap.get(score.zoneId)?.push(score);
		}

		// 6. 응답 데이터 구성
		const zoneStatuses: ZoneStatusDto[] = allZones.map((zone) => {
			const status = statusMap.get(zone.id);
			const teamScores = scoresMap.get(zone.id) || [];

			// 팀 점수 DTO 변환
			const teamScoreDtos: TeamScoreDto[] = teamScores.map((score) => ({
				teamId: score.teamId,
				teamName: score.team?.teamName || "",
				totalScore: score.totalScore,
			}));

			return {
				zoneId: zone.id,
				zoneName: zone.zoneName,
				zoneOrder: zone.zoneOrder,
				leadingTeamId: status?.leadingTeamId || null,
				leadingTeamName: status?.leadingTeam?.teamName || null,
				teamScores: teamScoreDtos,
			};
		});

		return zoneStatuses;
	}

	/**
	 * 특정 구역의 상세 정복 상태 조회
	 */
	async getZoneConquestDetail(periodId: string, zoneId: number) {
		// 1. 구역 정보 조회
		const zone = await this.zoneService.getZoneById(zoneId);

		// 2. 구역 정복 상태 조회
		const conquestStatus =
			await this.zoneConquestStatusRepository.findByPeriodAndZone(
				periodId,
				zoneId,
			);

		// 3. 특정 구역의 팀 점수 조회 (효율적)
		const teamScores =
			await this.zoneTeamScoreRepository.findZoneScoresByPeriod(
				periodId,
				zoneId,
			);

		// 4. 팀 점수 DTO 변환
		const teamScoreDtos: TeamScoreDto[] = teamScores.map((score) => ({
			teamId: score.teamId,
			teamName: score.team?.teamName || "",
			totalScore: score.totalScore,
		}));

		return {
			zoneId: zone.id,
			zoneName: zone.zoneName,
			zoneOrder: zone.zoneOrder,
			distanceKm: zone.distanceKm,
			leadingTeamId: conquestStatus?.leadingTeamId || null,
			leadingTeamName: conquestStatus?.leadingTeam?.teamName || null,
			teamScores: teamScoreDtos,
		};
	}
}

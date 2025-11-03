import { Injectable, NotFoundException } from "@nestjs/common";
import { ConquestPeriod } from "../entity/conquest-period.entity";
import { Team } from "../entity/team.entity";
import { UserPeriodStatus } from "../entity/user-period-status.entity";
import { ConquestPeriodRepository } from "../repository/conquest-period.repository";
import { TeamRepository } from "../repository/team.repository";
import { UserPeriodStatusRepository } from "../repository/user-period-status.repository";

/**
 * 정복전 비즈니스 로직 서비스
 */
@Injectable()
export class ConquestService {
	constructor(
		private readonly conquestPeriodRepository: ConquestPeriodRepository,
		readonly _teamRepository: TeamRepository,
		private readonly userPeriodStatusRepository: UserPeriodStatusRepository,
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
		// TODO: 구현 예정 - TeamRepository에 findAll() 메서드 필요
		return [];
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
}

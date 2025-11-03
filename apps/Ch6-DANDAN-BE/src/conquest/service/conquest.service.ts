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
}

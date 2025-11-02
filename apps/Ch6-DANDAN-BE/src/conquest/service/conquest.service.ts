import { Injectable } from "@nestjs/common";
import { ConquestPeriodRepository } from "../repository/conquest-period.repository";
import { TeamRepository } from "../repository/team.repository";

/**
 * 정복전 비즈니스 로직 서비스
 */
@Injectable()
export class ConquestService {
	constructor(
		private readonly conquestPeriodRepository: ConquestPeriodRepository,
		private readonly teamRepository: TeamRepository,
	) {}

	/**
	 * 현재 진행 중인 정복전 기간 조회
	 */
	async getCurrentPeriod() {
		// TODO: 구현 예정
		return null;
	}

	/**
	 * 전체 팀 목록 조회
	 */
	async getAllTeams() {
		// TODO: 구현 예정
		return [];
	}
}

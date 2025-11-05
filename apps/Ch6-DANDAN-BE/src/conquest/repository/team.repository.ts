import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Team } from "../entity/team.entity";

/**
 * 팀 리포지토리
 */
@Injectable()
export class TeamRepository {
	constructor(
		@InjectRepository(Team)
		private readonly repo: Repository<Team>,
	) {}

	async findOneById(id: string): Promise<Team> {
		const team = await this.repo.findOne({
			where: { id },
		});
		if (!team) {
			throw new NotFoundException(`팀을 찾을 수 없습니다. (ID: ${id})`);
		}
		return team;
	}

	/**
	 * 팀 이름으로 조회
	 */
	async findByTeamName(teamName: string): Promise<Team | null> {
		return await this.repo.findOne({
			where: { teamName },
		});
	}

	/**
	 * 모든 팀 조회
	 */
	async findAllTeams(): Promise<Team[]> {
		return await this.repo.find({
			order: { createdAt: "ASC" },
		});
	}
}

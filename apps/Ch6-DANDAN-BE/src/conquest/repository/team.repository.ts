import { Injectable } from "@nestjs/common";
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

	async findOneById(id: string): Promise<Team | null> {
		return await this.repo.findOne({
			where: { id },
		});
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

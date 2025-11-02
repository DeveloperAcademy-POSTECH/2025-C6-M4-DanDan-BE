import { DataSource } from "typeorm";
import { Team } from "../../conquest/entity/team.entity";

/**
 * Team Seeder
 * 백팀(White)과 청팀(Blue) 마스터 데이터 생성
 *
 * 실행 환경: development, production 모두
 */
export class TeamSeeder {
	async run(dataSource: DataSource): Promise<void> {
		const teamRepository = dataSource.getRepository(Team);

		// 이미 팀이 존재하는지 확인
		const existingTeamsCount = await teamRepository.count();
		if (existingTeamsCount > 0) {
			console.log("✅ Teams already exist. Skipping team seeding.");
			return;
		}

		// 팀 데이터
		const teams = [
			{
				teamName: "white",
				teamColor: "#FFFFFF",
				description: "백팀",
			},
			{
				teamName: "blue",
				teamColor: "#4A90E2",
				description: "청팀",
			},
		];

		// 팀 생성
		const createdTeams = teamRepository.create(teams);
		await teamRepository.save(createdTeams);

		console.log(`✅ Successfully seeded ${createdTeams.length} teams:`);
		for (const team of createdTeams) {
			console.log(
				`   - ${team.teamName} (${team.teamColor}): ${team.description}`,
			);
		}
	}
}

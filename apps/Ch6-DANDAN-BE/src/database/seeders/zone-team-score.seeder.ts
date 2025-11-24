import {
	ConquestPeriod,
	ConquestPeriodStatus,
} from "@conquest/entity/conquest-period.entity";
import { Team } from "@conquest/entity/team.entity";
import { ZoneTeamScore } from "@conquest/entity/zone-team-score.entity";
import { Zone } from "@zone/entity/zone.entity";
import { DataSource } from "typeorm";

/**
 * ZoneTeamScore Seeder
 * 15개 구역에 대해 Blue 9개, Yellow 6개 구역 점령 상태 생성
 * 구역 점령은 랜덤하게 배치 (연속적이지 않음)
 *
 * 실행 환경: SEED_TEST_DATA=true 일 때만 실행
 */
export class ZoneTeamScoreSeeder {
	async run(dataSource: DataSource): Promise<void> {
		const teamRepository = dataSource.getRepository(Team);
		const periodRepository = dataSource.getRepository(ConquestPeriod);
		const zoneRepository = dataSource.getRepository(Zone);
		const ztsRepository = dataSource.getRepository(ZoneTeamScore);

		// 이미 ZoneTeamScore가 존재하는지 확인
		const existingCount = await ztsRepository.count();
		if (existingCount >= 30) {
			// 15 zones * 2 teams
			console.log(
				"✅ ZoneTeamScore already exist. Skipping zone score seeding.",
			);
			return;
		}

		// 1. 활성 정복전 기간 조회
		const activePeriod = await periodRepository.findOne({
			where: { status: ConquestPeriodStatus.ACTIVE },
		});

		if (!activePeriod) {
			console.log("❌ No active conquest period found. Skipping.");
			return;
		}

		// 2. Blue, Yellow 팀 조회
		const blueTeam = await teamRepository.findOne({
			where: { teamName: "blue" },
		});
		const yellowTeam = await teamRepository.findOne({
			where: { teamName: "yellow" },
		});

		if (!blueTeam || !yellowTeam) {
			console.log("❌ Teams not found. Skipping.");
			return;
		}

		// 3. 모든 구역 조회 (1~15)
		const zones = await zoneRepository.find({
			order: { id: "ASC" },
		});

		if (zones.length < 15) {
			console.log(`❌ Not enough zones (${zones.length}). Need 15.`);
			return;
		}

		// 4. 15개 구역 중 9개는 Blue 우세, 6개는 Yellow 우세로 랜덤 배정
		const zoneIds = zones.map((z) => z.id);
		const shuffledZoneIds = this.shuffleArray([...zoneIds]);

		// Blue가 이기는 9개 구역
		const blueWinningZones = shuffledZoneIds.slice(0, 9);
		// Yellow가 이기는 6개 구역
		const yellowWinningZones = shuffledZoneIds.slice(9, 15);

		console.log(
			`   - Blue 우세 구역: ${blueWinningZones.sort((a, b) => a - b).join(", ")}`,
		);
		console.log(
			`   - Yellow 우세 구역: ${yellowWinningZones.sort((a, b) => a - b).join(", ")}`,
		);

		// 5. 각 구역에 대해 양 팀의 점수 생성
		const zoneTeamScores: Partial<ZoneTeamScore>[] = [];

		for (const zone of zones) {
			const isBlueWinning = blueWinningZones.includes(zone.id);

			// 우세팀: 50~100점, 열세팀: 10~49점 (점령 확실히 구분)
			const winnerScore = Math.floor(Math.random() * 51) + 50; // 50~100
			const loserScore = Math.floor(Math.random() * 40) + 10; // 10~49

			// Blue 팀 점수
			zoneTeamScores.push({
				periodId: activePeriod.id,
				zoneId: zone.id,
				teamId: blueTeam.id,
				totalScore: isBlueWinning ? winnerScore : loserScore,
			});

			// Yellow 팀 점수
			zoneTeamScores.push({
				periodId: activePeriod.id,
				zoneId: zone.id,
				teamId: yellowTeam.id,
				totalScore: isBlueWinning ? loserScore : winnerScore,
			});
		}

		// 6. 일괄 저장
		const createdScores = ztsRepository.create(zoneTeamScores);
		await ztsRepository.save(createdScores);

		// 7. 통계 출력
		const blueZoneTotal = zoneTeamScores
			.filter((s) => s.teamId === blueTeam.id)
			.reduce((sum, s) => sum + (s.totalScore || 0), 0);
		const yellowZoneTotal = zoneTeamScores
			.filter((s) => s.teamId === yellowTeam.id)
			.reduce((sum, s) => sum + (s.totalScore || 0), 0);

		console.log(
			`✅ Successfully seeded ${createdScores.length} zone team scores`,
		);
		console.log(`   - Blue 팀: 9개 구역 점령, 총점 ${blueZoneTotal}`);
		console.log(`   - Yellow 팀: 6개 구역 점령, 총점 ${yellowZoneTotal}`);
		console.log(`   - 점령 비율: 9:6 (Blue:Yellow)`);
	}

	/**
	 * 배열을 랜덤하게 섞는 Fisher-Yates 셔플
	 */
	private shuffleArray<T>(array: T[]): T[] {
		for (let i = array.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[array[i], array[j]] = [array[j], array[i]];
		}
		return array;
	}
}

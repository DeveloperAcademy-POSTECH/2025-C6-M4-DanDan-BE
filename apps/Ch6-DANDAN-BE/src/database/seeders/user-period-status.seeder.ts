import {
	ConquestPeriod,
	ConquestPeriodStatus,
} from "@conquest/entity/conquest-period.entity";
import { Team } from "@conquest/entity/team.entity";
import { UserPeriodStatus } from "@conquest/entity/user-period-status.entity";
import { User } from "@user/entity/user.entity";
import { DataSource } from "typeorm";

/**
 * UserPeriodStatus Seeder
 * 테스트 사용자 100명을 Blue(50명), Yellow(50명) 팀에 배정하고 점수 부여
 *
 * 실행 환경: SEED_TEST_DATA=true 일 때만 실행
 */
export class UserPeriodStatusSeeder {
	async run(dataSource: DataSource): Promise<void> {
		const userRepository = dataSource.getRepository(User);
		const teamRepository = dataSource.getRepository(Team);
		const periodRepository = dataSource.getRepository(ConquestPeriod);
		const upsRepository = dataSource.getRepository(UserPeriodStatus);

		// 이미 UserPeriodStatus가 존재하는지 확인
		const existingCount = await upsRepository.count();
		if (existingCount >= 100) {
			console.log(
				"✅ UserPeriodStatus already exist. Skipping status seeding.",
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

		// 3. 모든 테스트 사용자 조회
		const users = await userRepository.find({
			order: { createdAt: "ASC" },
		});

		if (users.length < 100) {
			console.log(`❌ Not enough users (${users.length}). Need 100.`);
			return;
		}

		// 4. 사용자를 섞어서 50:50으로 팀 배정
		const shuffledUsers = this.shuffleArray([...users]);
		const blueUsers = shuffledUsers.slice(0, 50);
		const yellowUsers = shuffledUsers.slice(50, 100);

		// 5. 점수 분포 생성 (다양한 점수 범위)
		const userPeriodStatuses: Partial<UserPeriodStatus>[] = [];
		const now = new Date();

		// Blue 팀 50명 (점수: 1~100 랜덤)
		for (let i = 0; i < blueUsers.length; i++) {
			const score = this.getRandomScore(i, blueUsers.length);
			userPeriodStatuses.push({
				userId: blueUsers[i].id,
				periodId: activePeriod.id,
				teamId: blueTeam.id,
				totalScore: score,
				firstAcquiredAt: new Date(
					now.getTime() - Math.random() * 7 * 24 * 60 * 60 * 1000,
				),
				rankInTeam: null,
				rankOverall: null,
			});
		}

		// Yellow 팀 50명 (점수: 1~100 랜덤)
		for (let i = 0; i < yellowUsers.length; i++) {
			const score = this.getRandomScore(i, yellowUsers.length);
			userPeriodStatuses.push({
				userId: yellowUsers[i].id,
				periodId: activePeriod.id,
				teamId: yellowTeam.id,
				totalScore: score,
				firstAcquiredAt: new Date(
					now.getTime() - Math.random() * 7 * 24 * 60 * 60 * 1000,
				),
				rankInTeam: null,
				rankOverall: null,
			});
		}

		// 6. 일괄 저장
		const createdStatuses = upsRepository.create(userPeriodStatuses);
		await upsRepository.save(createdStatuses);

		// 7. 통계 출력
		const blueTotal = userPeriodStatuses
			.filter((s) => s.teamId === blueTeam.id)
			.reduce((sum, s) => sum + (s.totalScore || 0), 0);
		const yellowTotal = userPeriodStatuses
			.filter((s) => s.teamId === yellowTeam.id)
			.reduce((sum, s) => sum + (s.totalScore || 0), 0);

		console.log(
			`✅ Successfully seeded ${createdStatuses.length} user period statuses`,
		);
		console.log(`   - Blue 팀: 50명, 총점 ${blueTotal}`);
		console.log(`   - Yellow 팀: 50명, 총점 ${yellowTotal}`);
		console.log(`   - Period: ${activePeriod.id}`);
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

	/**
	 * 인덱스 기반 랜덤 점수 생성
	 * 상위 20%: 높은 점수 (50~100)
	 * 중위 40%: 중간 점수 (20~50)
	 * 하위 40%: 낮은 점수 (1~20)
	 */
	private getRandomScore(index: number, total: number): number {
		const percentile = index / total;

		if (percentile < 0.2) {
			// 상위 20%: 50~100점
			return Math.floor(Math.random() * 51) + 50;
		}
		if (percentile < 0.6) {
			// 중위 40%: 20~50점
			return Math.floor(Math.random() * 31) + 20;
		}
		// 하위 40%: 1~20점
		return Math.floor(Math.random() * 20) + 1;
	}
}

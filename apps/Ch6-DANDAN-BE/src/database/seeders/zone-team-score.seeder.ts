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

		// 4. 15개 구역 중 9개는 Blue 우세, 6개는 Yellow 우세로 배정
		// 같은 팀이 최대 3개까지만 연속되도록 제한
		const blueWinningPattern = this.generateBalancedDistribution(15, 9, 3);

		// Blue가 이기는 구역과 Yellow가 이기는 구역 분리
		const blueWinningZones: number[] = [];
		const yellowWinningZones: number[] = [];

		zones.forEach((zone, index) => {
			if (blueWinningPattern[index]) {
				blueWinningZones.push(zone.id);
			} else {
				yellowWinningZones.push(zone.id);
			}
		});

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

			// 우세팀: 26~50점, 열세팀: 10~25점 (점령 확실히 구분)
			const winnerScore = Math.floor(Math.random() * 25) + 26; // 26~50
			const loserScore = Math.floor(Math.random() * 16) + 10; // 10~25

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
	 * 연속 제한을 만족하는 분포 생성
	 * @param totalCount 전체 구역 수
	 * @param trueCount true(Blue 우세)의 개수
	 * @param maxConsecutive 최대 연속 허용 수
	 * @returns boolean 배열 (true = Blue 우세, false = Yellow 우세)
	 */
	private generateBalancedDistribution(
		totalCount: number,
		trueCount: number,
		maxConsecutive: number,
	): boolean[] {
		const maxAttempts = 100;

		for (let attempt = 0; attempt < maxAttempts; attempt++) {
			// true/false 배열 생성 후 셔플
			const distribution: boolean[] = [
				...Array(trueCount).fill(true),
				...Array(totalCount - trueCount).fill(false),
			];
			this.shuffleArray(distribution);

			// 연속 제한 검증
			if (!this.hasExcessiveConsecutive(distribution, maxConsecutive)) {
				return distribution;
			}
		}

		// 최대 시도 후에도 실패하면 수동으로 조정
		console.log(
			`⚠️ Could not generate balanced distribution in ${maxAttempts} attempts. Using manual adjustment.`,
		);
		return this.createManualDistribution(totalCount, trueCount, maxConsecutive);
	}

	/**
	 * 연속된 같은 값이 maxConsecutive를 초과하는지 체크
	 */
	private hasExcessiveConsecutive(
		arr: boolean[],
		maxConsecutive: number,
	): boolean {
		let consecutiveCount = 1;

		for (let i = 1; i < arr.length; i++) {
			if (arr[i] === arr[i - 1]) {
				consecutiveCount++;
				if (consecutiveCount > maxConsecutive) {
					return true;
				}
			} else {
				consecutiveCount = 1;
			}
		}

		return false;
	}

	/**
	 * 수동으로 연속 제한을 만족하는 분포 생성
	 * 패턴: 최대 3개씩 교대로 배치
	 */
	private createManualDistribution(
		totalCount: number,
		trueCount: number,
		maxConsecutive: number,
	): boolean[] {
		const result: boolean[] = [];
		let remainingTrue = trueCount;
		let remainingFalse = totalCount - trueCount;

		while (result.length < totalCount) {
			// 현재 연속 카운트 확인
			const lastValue = result.length > 0 ? result[result.length - 1] : null;
			let currentConsecutive = 0;

			for (let i = result.length - 1; i >= 0 && result[i] === lastValue; i--) {
				currentConsecutive++;
			}

			// 다음 값 결정
			let nextValue: boolean;

			if (remainingTrue === 0) {
				nextValue = false;
			} else if (remainingFalse === 0) {
				nextValue = true;
			} else if (lastValue === true && currentConsecutive >= maxConsecutive) {
				nextValue = false;
			} else if (lastValue === false && currentConsecutive >= maxConsecutive) {
				nextValue = true;
			} else {
				// 랜덤 선택 (남은 비율에 따라)
				nextValue =
					Math.random() < remainingTrue / (remainingTrue + remainingFalse);
			}

			result.push(nextValue);
			if (nextValue) {
				remainingTrue--;
			} else {
				remainingFalse--;
			}
		}

		return result;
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

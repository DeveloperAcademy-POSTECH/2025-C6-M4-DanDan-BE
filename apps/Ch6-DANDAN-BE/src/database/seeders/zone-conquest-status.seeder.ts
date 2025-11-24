import {
	ConquestPeriod,
	ConquestPeriodStatus,
} from "@conquest/entity/conquest-period.entity";
import { ZoneConquestStatus } from "@conquest/entity/zone-conquest-status.entity";
import { ZoneTeamScore } from "@conquest/entity/zone-team-score.entity";
import { Zone } from "@zone/entity/zone.entity";
import { DataSource } from "typeorm";

/**
 * ZoneConquestStatus Seeder
 * ZoneTeamScore 데이터를 기반으로 각 구역의 선두 팀을 결정하여 ZoneConquestStatus 생성
 *
 * 실행 환경: SEED_TEST_DATA=true 일 때만 실행
 * 의존성: ZoneTeamScore 시더가 먼저 실행되어야 함
 */
export class ZoneConquestStatusSeeder {
	async run(dataSource: DataSource): Promise<void> {
		const periodRepository = dataSource.getRepository(ConquestPeriod);
		const zoneRepository = dataSource.getRepository(Zone);
		const ztsRepository = dataSource.getRepository(ZoneTeamScore);
		const zcsRepository = dataSource.getRepository(ZoneConquestStatus);

		// 이미 ZoneConquestStatus가 존재하는지 확인
		const existingCount = await zcsRepository.count();
		if (existingCount >= 15) {
			console.log(
				"✅ ZoneConquestStatus already exist. Skipping conquest status seeding.",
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

		// 2. 모든 구역 조회
		const zones = await zoneRepository.find({
			order: { id: "ASC" },
		});

		if (zones.length < 15) {
			console.log(`❌ Not enough zones (${zones.length}). Need 15.`);
			return;
		}

		// 3. 현재 기간의 모든 ZoneTeamScore 조회
		const zoneTeamScores = await ztsRepository.find({
			where: { periodId: activePeriod.id },
		});

		if (zoneTeamScores.length === 0) {
			console.log(
				"❌ No ZoneTeamScore data found. Run ZoneTeamScoreSeeder first.",
			);
			return;
		}

		// 4. 구역별로 점수를 그룹화하여 선두 팀 결정
		const zoneScoreMap = new Map<
			number,
			{ teamId: string; totalScore: number }[]
		>();

		for (const score of zoneTeamScores) {
			const existing = zoneScoreMap.get(score.zoneId) || [];
			existing.push({ teamId: score.teamId, totalScore: score.totalScore });
			zoneScoreMap.set(score.zoneId, existing);
		}

		// 5. 각 구역의 선두 팀 결정 및 ZoneConquestStatus 생성
		const conquestStatuses: Partial<ZoneConquestStatus>[] = [];
		const conquestResults: { zoneId: number; leadingTeamId: string | null }[] =
			[];

		for (const zone of zones) {
			const scores = zoneScoreMap.get(zone.id) || [];

			let leadingTeamId: string | null = null;

			if (scores.length > 0) {
				// 점수가 가장 높은 팀 찾기
				const sortedScores = scores.sort((a, b) => b.totalScore - a.totalScore);
				const topScore = sortedScores[0];

				// 동점인 경우 null (경합 중)
				if (
					sortedScores.length > 1 &&
					sortedScores[0].totalScore === sortedScores[1].totalScore
				) {
					leadingTeamId = null;
				} else {
					leadingTeamId = topScore.teamId;
				}
			}

			conquestStatuses.push({
				periodId: activePeriod.id,
				zoneId: zone.id,
				leadingTeamId,
			});

			conquestResults.push({ zoneId: zone.id, leadingTeamId });
		}

		// 6. 일괄 저장
		const createdStatuses = zcsRepository.create(conquestStatuses);
		await zcsRepository.save(createdStatuses);

		// 7. 통계 출력
		const conqueredByTeam = new Map<string, number>();
		for (const result of conquestResults) {
			if (result.leadingTeamId) {
				const count = conqueredByTeam.get(result.leadingTeamId) || 0;
				conqueredByTeam.set(result.leadingTeamId, count + 1);
			}
		}

		console.log(
			`✅ Successfully seeded ${createdStatuses.length} zone conquest statuses`,
		);

		// 팀 이름 조회를 위해 ZoneTeamScore에서 team 정보 활용
		const teamIds = [...new Set(zoneTeamScores.map((s) => s.teamId))];

		for (const teamId of teamIds) {
			const count = conqueredByTeam.get(teamId) || 0;
			console.log(`   - Team ${teamId.slice(0, 8)}...: ${count}개 구역 점령`);
		}

		const contested = conquestResults.filter(
			(r) => r.leadingTeamId === null,
		).length;
		if (contested > 0) {
			console.log(`   - 경합 중: ${contested}개 구역`);
		}
	}
}

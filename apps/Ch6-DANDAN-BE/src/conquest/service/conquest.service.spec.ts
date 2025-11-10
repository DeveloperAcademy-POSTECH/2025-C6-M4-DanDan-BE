import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { StorageService } from "@storage/service/storage.service";
import { UserRepository } from "@user/repository/user.repository";
import { ZoneService } from "@zone/service/zone.service";
import { ScoreAcquisitionRepository } from "@/score/repository/score-acquisition.repository";
import type { ConquestPeriod } from "../entity/conquest-period.entity";
import type { UserPeriodStatus } from "../entity/user-period-status.entity";
import { ConquestPeriodRepository } from "../repository/conquest-period.repository";
import { PeriodUserMapRepository } from "../repository/period-user-map.repository";
import { RankSnapshotRepository } from "../repository/rank-snapshot.repository";
import { TeamRepository } from "../repository/team.repository";
import { UserPeriodStatusRepository } from "../repository/user-period-status.repository";
import { ZoneConquestStatusRepository } from "../repository/zone-conquest-status.repository";
import { ZoneTeamScoreRepository } from "../repository/zone-team-score.repository";
import { ConquestService } from "./conquest.service";
import { RedisCacheService } from "./redis-cache.service";

describe("ConquestService", () => {
	let service: ConquestService;
	let conquestPeriodRepository: jest.Mocked<ConquestPeriodRepository>;
	let teamRepository: jest.Mocked<TeamRepository>;
	let userPeriodStatusRepository: jest.Mocked<UserPeriodStatusRepository>;
	let zoneConquestStatusRepository: jest.Mocked<ZoneConquestStatusRepository>;
	let zoneTeamScoreRepository: jest.Mocked<ZoneTeamScoreRepository>;
	let rankSnapshotRepository: jest.Mocked<RankSnapshotRepository>;
	let periodUserMapRepository: jest.Mocked<PeriodUserMapRepository>;
	let userRepository: jest.Mocked<UserRepository>;
	let zoneService: jest.Mocked<ZoneService>;
	let cacheService: jest.Mocked<RedisCacheService>;
	let storageService: jest.Mocked<StorageService>;
	let scoreAcquisitionRepository: jest.Mocked<ScoreAcquisitionRepository>;

	beforeEach(async () => {
		// Mock Repository & Service 객체 생성
		const mockConquestPeriodRepository = {
			findActivePeriod: jest.fn(),
			findById: jest.fn(),
			create: jest.fn(),
			update: jest.fn(),
			findAllByPeriod: jest.fn(),
		};

		const mockTeamRepository = {
			findAllTeams: jest.fn(),
			findOneById: jest.fn(),
			findByTeamName: jest.fn(),
		};

		const mockUserPeriodStatusRepository = {
			findByUserAndPeriod: jest.fn(),
			findTeamRanking: jest.fn(),
			findOverallRanking: jest.fn(),
			findAllByPeriod: jest.fn(),
			countByTeam: jest.fn(),
			countByPeriod: jest.fn(),
			create: jest.fn(),
			createMany: jest.fn(),
		};

		const mockZoneConquestStatusRepository = {
			findAllByPeriod: jest.fn(),
			findByPeriodAndZone: jest.fn(),
			findByLeadingTeam: jest.fn(),
			upsert: jest.fn(),
		};

		const mockZoneTeamScoreRepository = {
			findAllZoneScoresByPeriod: jest.fn(),
			findZoneScoresByPeriod: jest.fn(),
		};

		const mockRankSnapshotRepository = {
			findUserHistoryPaginated: jest.fn(),
			findByUserAndPeriod: jest.fn(),
			createMany: jest.fn(),
		};

		const mockPeriodUserMapRepository = {
			findByPeriodAndUser: jest.fn(),
			create: jest.fn(),
			delete: jest.fn(),
		};

		const mockUserRepository = {
			findAll: jest.fn(),
			incrementVictoryCount: jest.fn(),
		};

		const mockZoneService = {
			getZoneById: jest.fn(),
			getAllZones: jest.fn(),
		};

		const mockCacheService = {
			get: jest.fn(),
			set: jest.fn(),
			del: jest.fn(),
			deletePattern: jest.fn(),
			getZoneStatus: jest.fn(),
			setZoneStatus: jest.fn(),
			getZoneDetail: jest.fn(),
			setZoneDetail: jest.fn(),
			getTeamRanking: jest.fn(),
			setTeamRanking: jest.fn(),
			getTeamsRanking: jest.fn(),
			setTeamsRanking: jest.fn(),
			getMyRank: jest.fn(),
			setMyRank: jest.fn(),
			getTeamStats: jest.fn(),
			setTeamStats: jest.fn(),
			invalidateRankings: jest.fn(),
			invalidateZoneStatus: jest.fn(),
		};

		const mockStorageService = {
			uploadFile: jest.fn(),
			deleteFile: jest.fn(),
			uploadFiles: jest.fn(),
			deleteFiles: jest.fn(),
		};

		const mockScoreAcquisitionRepository = {
			findByWalkCompletionId: jest.fn(),
			countByUserPeriodAndDateRange: jest.fn(),
		};

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				ConquestService,
				{
					provide: ConquestPeriodRepository,
					useValue: mockConquestPeriodRepository,
				},
				{ provide: TeamRepository, useValue: mockTeamRepository },
				{
					provide: UserPeriodStatusRepository,
					useValue: mockUserPeriodStatusRepository,
				},
				{
					provide: ZoneConquestStatusRepository,
					useValue: mockZoneConquestStatusRepository,
				},
				{
					provide: ZoneTeamScoreRepository,
					useValue: mockZoneTeamScoreRepository,
				},
				{
					provide: RankSnapshotRepository,
					useValue: mockRankSnapshotRepository,
				},
				{
					provide: PeriodUserMapRepository,
					useValue: mockPeriodUserMapRepository,
				},
				{ provide: UserRepository, useValue: mockUserRepository },
				{ provide: ZoneService, useValue: mockZoneService },
				{ provide: RedisCacheService, useValue: mockCacheService },
				{ provide: StorageService, useValue: mockStorageService },
				{
					provide: ScoreAcquisitionRepository,
					useValue: mockScoreAcquisitionRepository,
				},
			],
		}).compile();

		service = module.get<ConquestService>(ConquestService);
		conquestPeriodRepository = module.get(ConquestPeriodRepository);
		teamRepository = module.get(TeamRepository);
		userPeriodStatusRepository = module.get(UserPeriodStatusRepository);
		zoneConquestStatusRepository = module.get(ZoneConquestStatusRepository);
		zoneTeamScoreRepository = module.get(ZoneTeamScoreRepository);
		rankSnapshotRepository = module.get(RankSnapshotRepository);
		periodUserMapRepository = module.get(PeriodUserMapRepository);
		userRepository = module.get(UserRepository);
		zoneService = module.get(ZoneService);
		cacheService = module.get(RedisCacheService);
		storageService = module.get(StorageService);
		scoreAcquisitionRepository = module.get(ScoreAcquisitionRepository);
	});

	afterEach(() => {
		jest.clearAllMocks();
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// 기본 조회 메서드 (Basic Query Methods)
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("getCurrentPeriod", () => {
		it("현재 진행 중인 정복전 기간을 반환해야 한다", async () => {
			// Arrange
			const mockPeriod: Partial<ConquestPeriod> = {
				id: "period-uuid-1",
				weekIndex: 1,
				startDate: new Date("2025-11-04T00:00:00.000Z"),
				endDate: new Date("2025-11-10T23:59:59.999Z"),
				status: "active" as any,
				winningTeamId: null,
			};
			conquestPeriodRepository.findActivePeriod.mockResolvedValue(
				mockPeriod as ConquestPeriod,
			);

			// Act
			const result = await service.getCurrentPeriod();

			// Assert
			expect(result).toEqual(mockPeriod);
			expect(conquestPeriodRepository.findActivePeriod).toHaveBeenCalledTimes(
				1,
			);
		});

		it("진행 중인 정복전이 없으면 NotFoundException을 던져야 한다", async () => {
			// Arrange
			conquestPeriodRepository.findActivePeriod.mockResolvedValue(null);

			// Act & Assert
			await expect(service.getCurrentPeriod()).rejects.toThrow(
				NotFoundException,
			);
			await expect(service.getCurrentPeriod()).rejects.toThrow(
				"현재 진행 중인 정복전 기간을 찾을 수 없습니다.",
			);
			expect(conquestPeriodRepository.findActivePeriod).toHaveBeenCalledTimes(
				2,
			);
		});
	});

	describe("getAllTeams", () => {
		it("모든 팀 목록을 반환해야 한다", async () => {
			// Arrange
			const mockTeams = [
				{ id: "team-1", teamName: "백팀", teamColor: "#FFFFFF" },
				{ id: "team-2", teamName: "청팀", teamColor: "#0000FF" },
			];
			teamRepository.findAllTeams.mockResolvedValue(mockTeams as any);

			// Act
			const result = await service.getAllTeams();

			// Assert
			expect(result).toEqual(mockTeams);
			expect(teamRepository.findAllTeams).toHaveBeenCalledTimes(1);
		});

		it("팀이 없으면 빈 배열을 반환해야 한다", async () => {
			// Arrange
			teamRepository.findAllTeams.mockResolvedValue([]);

			// Act
			const result = await service.getAllTeams();

			// Assert
			expect(result).toEqual([]);
			expect(teamRepository.findAllTeams).toHaveBeenCalledTimes(1);
		});
	});

	describe("isTeamExist", () => {
		it("팀이 존재하면 true를 반환해야 한다", async () => {
			// Arrange
			const teamId = "team-uuid-1";
			teamRepository.findOneById.mockResolvedValue({
				id: teamId,
				teamName: "백팀",
			} as any);

			// Act
			const result = await service.isTeamExist(teamId);

			// Assert
			expect(result).toBe(true);
			expect(teamRepository.findOneById).toHaveBeenCalledWith(teamId);
		});

		it("팀이 존재하지 않으면 false를 반환해야 한다", async () => {
			// Arrange
			const teamId = "nonexistent-team";
			teamRepository.findOneById.mockResolvedValue(null);

			// Act
			const result = await service.isTeamExist(teamId);

			// Assert
			expect(result).toBe(false);
			expect(teamRepository.findOneById).toHaveBeenCalledWith(teamId);
		});
	});

	describe("getTeamByName", () => {
		it("팀 이름으로 팀을 조회해야 한다", async () => {
			// Arrange
			const teamName = "백팀";
			const mockTeam = {
				id: "team-uuid-1",
				teamName: "백팀",
				teamColor: "#FFFFFF",
			};
			teamRepository.findByTeamName.mockResolvedValue(mockTeam as any);

			// Act
			const result = await service.getTeamByName(teamName);

			// Assert
			expect(result).toEqual(mockTeam);
			expect(teamRepository.findByTeamName).toHaveBeenCalledWith(teamName);
		});

		it("존재하지 않는 팀 이름이면 NotFoundException을 던져야 한다", async () => {
			// Arrange
			const teamName = "존재하지않는팀";
			teamRepository.findByTeamName.mockResolvedValue(null);

			// Act & Assert
			await expect(service.getTeamByName(teamName)).rejects.toThrow(
				NotFoundException,
			);
			await expect(service.getTeamByName(teamName)).rejects.toThrow(
				`존재하지 않는 팀입니다: ${teamName}`,
			);
		});
	});

	describe("getUserPeriodStatus", () => {
		it("사용자의 정복전 기간 상태를 반환해야 한다", async () => {
			// Arrange
			const userId = "user-uuid-1";
			const periodId = "period-uuid-1";
			const mockUserStatus: Partial<UserPeriodStatus> = {
				id: "status-uuid-1",
				userId,
				periodId,
				teamId: "team-uuid-1",
				totalScore: 42,
				rankInTeam: 5,
				rankOverall: 15,
			};
			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(
				mockUserStatus as UserPeriodStatus,
			);

			// Act
			const result = await service.getUserPeriodStatus(userId, periodId);

			// Assert
			expect(result).toEqual(mockUserStatus);
			expect(
				userPeriodStatusRepository.findByUserAndPeriod,
			).toHaveBeenCalledWith(userId, periodId);
			expect(
				userPeriodStatusRepository.findByUserAndPeriod,
			).toHaveBeenCalledTimes(1);
		});

		it("해당 사용자의 정복전 기간 정보가 없으면 NotFoundException을 던져야 한다", async () => {
			// Arrange
			const userId = "user-uuid-1";
			const periodId = "period-uuid-1";
			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(null);

			// Act & Assert
			await expect(
				service.getUserPeriodStatus(userId, periodId),
			).rejects.toThrow(NotFoundException);
			await expect(
				service.getUserPeriodStatus(userId, periodId),
			).rejects.toThrow("해당 사용자의 정복전 기간 정보를 찾을 수 없습니다.");
			expect(
				userPeriodStatusRepository.findByUserAndPeriod,
			).toHaveBeenCalledTimes(2);
		});
	});

	describe("assignTeamToUserInPeriod", () => {
		it("사용자를 팀에 배정해야 한다", async () => {
			// Arrange
			const userId = "user-uuid-1";
			const teamId = "team-uuid-1";
			const periodId = "period-uuid-1";
			const mockUserStatus = {
				userId,
				periodId,
				teamId,
				totalScore: 0,
			};
			userPeriodStatusRepository.create.mockResolvedValue(
				mockUserStatus as any,
			);

			// Act
			const result = await service.assignTeamToUserInPeriod(
				userId,
				teamId,
				periodId,
			);

			// Assert
			expect(result).toEqual(mockUserStatus);
			expect(userPeriodStatusRepository.create).toHaveBeenCalledWith({
				userId,
				periodId,
				teamId,
				totalScore: 0,
			});
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// 구역 정복 상태 메서드 (Zone Conquest Methods)
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("getZonesConquestStatus", () => {
		it("캐시된 데이터가 있으면 캐시에서 반환해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";
			const cachedData = [
				{
					zoneId: 1,
					zoneName: "구역1",
					leadingTeamId: "team-uuid-1",
					leadingTeamName: "백팀",
					teamScores: [
						{ teamId: "team-uuid-1", teamName: "백팀", totalScore: 50 },
						{ teamId: "team-uuid-2", teamName: "청팀", totalScore: 30 },
					],
				},
			];
			cacheService.getZoneStatus.mockResolvedValue(cachedData);

			// Act
			const result = await service.getZonesConquestStatus(periodId);

			// Assert
			expect(result).toEqual(cachedData);
			expect(cacheService.getZoneStatus).toHaveBeenCalledWith(periodId);
			expect(cacheService.getZoneStatus).toHaveBeenCalledTimes(1);
			// DB 조회가 일어나지 않았는지 확인
			expect(zoneService.getAllZones).not.toHaveBeenCalled();
			expect(
				zoneConquestStatusRepository.findAllByPeriod,
			).not.toHaveBeenCalled();
		});

		it("캐시가 없으면 DB에서 조회하고 데이터를 구성해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";

			// 캐시 없음
			cacheService.getZoneStatus.mockResolvedValue(null);

			// 모든 구역
			const mockZones = [
				{ id: 1, zoneName: "구역1", zoneOrder: 1 },
				{ id: 2, zoneName: "구역2", zoneOrder: 2 },
			];
			zoneService.getAllZones.mockResolvedValue(mockZones as any);

			// 정복 상태 (구역1은 백팀이 선점, 구역2는 경합)
			const mockConquestStatuses = [
				{
					zoneId: 1,
					leadingTeamId: "team-uuid-1",
					leadingTeam: { teamName: "백팀" },
				},
				{ zoneId: 2, leadingTeamId: null, leadingTeam: null },
			];
			zoneConquestStatusRepository.findAllByPeriod.mockResolvedValue(
				mockConquestStatuses as any,
			);

			// 팀 점수
			const mockZoneTeamScores = [
				{
					zoneId: 1,
					teamId: "team-uuid-1",
					team: { teamName: "백팀" },
					totalScore: 50,
				},
				{
					zoneId: 1,
					teamId: "team-uuid-2",
					team: { teamName: "청팀" },
					totalScore: 30,
				},
				{
					zoneId: 2,
					teamId: "team-uuid-1",
					team: { teamName: "백팀" },
					totalScore: 20,
				},
				{
					zoneId: 2,
					teamId: "team-uuid-2",
					team: { teamName: "청팀" },
					totalScore: 20,
				},
			];
			zoneTeamScoreRepository.findAllZoneScoresByPeriod.mockResolvedValue(
				mockZoneTeamScores as any,
			);

			// 캐시 저장
			cacheService.setZoneStatus.mockResolvedValue(undefined);

			// Act
			const result = await service.getZonesConquestStatus(periodId);

			// Assert
			expect(result).toHaveLength(2);
			expect(result[0].zoneId).toBe(1);
			expect(result[0].leadingTeamId).toBe("team-uuid-1");
			expect(result[0].teamScores).toHaveLength(2);
			expect(result[1].zoneId).toBe(2);
			expect(result[1].leadingTeamId).toBeNull();
			expect(result[1].teamScores).toHaveLength(2);

			// 메서드 호출 확인
			expect(cacheService.getZoneStatus).toHaveBeenCalledWith(periodId);
			expect(zoneService.getAllZones).toHaveBeenCalledTimes(1);
			expect(zoneConquestStatusRepository.findAllByPeriod).toHaveBeenCalledWith(
				periodId,
			);
			expect(
				zoneTeamScoreRepository.findAllZoneScoresByPeriod,
			).toHaveBeenCalledWith(periodId);
			expect(cacheService.setZoneStatus).toHaveBeenCalledWith(
				periodId,
				expect.any(Array),
			);
		});
	});

	describe("getZoneConquestDetail", () => {
		it("캐시된 데이터가 있으면 캐시에서 반환해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";
			const zoneId = 1;
			const cachedData = {
				zoneId: 1,
				zoneName: "구역1",
				distanceKm: 1.5,
				leadingTeamId: "team-uuid-1",
				leadingTeamName: "백팀",
				teamScores: [
					{ teamId: "team-uuid-1", teamName: "백팀", totalScore: 50 },
				],
			};
			cacheService.getZoneDetail.mockResolvedValue(cachedData);

			// Act
			const result = await service.getZoneConquestDetail(periodId, zoneId);

			// Assert
			expect(result).toEqual(cachedData);
			expect(cacheService.getZoneDetail).toHaveBeenCalledWith(periodId, zoneId);
		});

		it("캐시가 없으면 DB에서 조회하고 데이터를 구성해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";
			const zoneId = 1;

			cacheService.getZoneDetail.mockResolvedValue(null);

			const mockZone = {
				id: 1,
				zoneName: "구역1",
				distanceKm: 1.5,
			};
			zoneService.getZoneById.mockResolvedValue(mockZone as any);

			const mockConquestStatus = {
				zoneId: 1,
				leadingTeamId: "team-uuid-1",
				leadingTeam: { teamName: "백팀" },
			};
			zoneConquestStatusRepository.findByPeriodAndZone.mockResolvedValue(
				mockConquestStatus as any,
			);

			const mockTeamScores = [
				{
					teamId: "team-uuid-1",
					team: { teamName: "백팀" },
					totalScore: 50,
				},
			];
			zoneTeamScoreRepository.findZoneScoresByPeriod.mockResolvedValue(
				mockTeamScores as any,
			);

			cacheService.setZoneDetail.mockResolvedValue(undefined);

			// Act
			const result = await service.getZoneConquestDetail(periodId, zoneId);

			// Assert
			expect(result.zoneId).toBe(1);
			expect(result.zoneName).toBe("구역1");
			expect(result.distanceKm).toBe(1.5);
			expect(result.leadingTeamId).toBe("team-uuid-1");
			expect(result.teamScores).toHaveLength(1);
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// 랭킹 메서드 (Ranking Methods)
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("getTeamRanking", () => {
		it("캐시된 데이터가 있으면 캐시에서 반환해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";
			const teamId = "team-uuid-1";
			const cachedData = {
				periodId,
				teamId,
				teamName: "백팀",
				teamColor: "#FFFFFF",
				rankings: [],
			};
			cacheService.getTeamRanking.mockResolvedValue(cachedData);

			// Act
			const result = await service.getTeamRanking(periodId, teamId);

			// Assert
			expect(result).toEqual(cachedData);
			expect(cacheService.getTeamRanking).toHaveBeenCalledWith(
				periodId,
				teamId,
			);
		});

		it("캐시가 없으면 DB에서 조회하고 랭킹을 구성해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";
			const teamId = "team-uuid-1";

			cacheService.getTeamRanking.mockResolvedValue(null);

			const mockTeam = {
				id: teamId,
				teamName: "백팀",
				teamColor: "#FFFFFF",
			};
			teamRepository.findOneById.mockResolvedValue(mockTeam as any);

			const mockUserStatuses = [
				{
					userId: "user-1",
					totalScore: 100,
					user: { name: "사용자1", profileUrl: null },
					team: { teamName: "백팀", teamColor: "#FFFFFF" },
				},
				{
					userId: "user-2",
					totalScore: 90,
					user: { name: "사용자2", profileUrl: null },
					team: { teamName: "백팀", teamColor: "#FFFFFF" },
				},
			];
			userPeriodStatusRepository.findTeamRanking.mockResolvedValue(
				mockUserStatuses as any,
			);

			cacheService.setTeamRanking.mockResolvedValue(undefined);

			// Act
			const result = await service.getTeamRanking(periodId, teamId);

			// Assert
			expect(result.teamName).toBe("백팀");
			expect(result.rankings).toHaveLength(2);
			expect(result.rankings[0].ranking).toBe(1);
			expect(result.rankings[1].ranking).toBe(2);
		});
	});

	describe("getTeamsRanking", () => {
		it("캐시된 데이터가 있으면 캐시에서 반환해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";
			const cachedData = [
				{
					teamId: "team-1",
					teamName: "백팀",
					teamColor: "#FFFFFF",
					conqueredZones: 8,
					rank: 1,
				},
				{
					teamId: "team-2",
					teamName: "청팀",
					teamColor: "#0000FF",
					conqueredZones: 6,
					rank: 2,
				},
			];
			cacheService.getTeamsRanking.mockResolvedValue(cachedData);

			// Act
			const result = await service.getTeamsRanking(periodId);

			// Assert
			expect(result).toEqual(cachedData);
			expect(cacheService.getTeamsRanking).toHaveBeenCalledWith(periodId);
		});

		it("캐시가 없으면 팀별 점령 구역 수를 계산하여 반환해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";
			const whiteTeamId = "team-uuid-white";
			const blueTeamId = "team-uuid-blue";

			cacheService.getTeamsRanking.mockResolvedValue(null);

			const mockTeams = [
				{ id: whiteTeamId, teamName: "백팀", teamColor: "#FFFFFF" },
				{ id: blueTeamId, teamName: "청팀", teamColor: "#0000FF" },
			];
			teamRepository.findAllTeams.mockResolvedValue(mockTeams as any);

			const mockZoneStatuses = [
				// 백팀이 8개 점령
				...Array.from({ length: 8 }, (_, i) => ({
					zoneId: i + 1,
					leadingTeamId: whiteTeamId,
					leadingTeam: { teamName: "백팀" },
				})),
				// 청팀이 5개 점령
				...Array.from({ length: 5 }, (_, i) => ({
					zoneId: i + 9,
					leadingTeamId: blueTeamId,
					leadingTeam: { teamName: "청팀" },
				})),
			];
			zoneConquestStatusRepository.findAllByPeriod.mockResolvedValue(
				mockZoneStatuses as any,
			);

			cacheService.setTeamsRanking.mockResolvedValue(undefined);

			// Act
			const result = await service.getTeamsRanking(periodId);

			// Assert
			expect(result).toHaveLength(2);
			expect(result[0].teamName).toBe("백팀");
			expect(result[0].conqueredZones).toBe(8);
			expect(result[0].rank).toBe(1);
			expect(result[1].teamName).toBe("청팀");
			expect(result[1].conqueredZones).toBe(5);
			expect(result[1].rank).toBe(2);
		});
	});

	describe("getMyRank", () => {
		it("캐시된 데이터가 있으면 캐시에서 반환해야 한다", async () => {
			// Arrange
			const userId = "user-uuid-1";
			const periodId = "period-uuid-1";
			const cachedData = {
				periodId,
				userId,
				userName: "홍길동",
				profileUrl: "https://example.com/profile.jpg",
				totalScore: 42,
				rankInTeam: 3,
				rankOverall: 15,
				teamId: "team-uuid-1",
				teamName: "백팀",
				teamColor: "#FFFFFF",
			};
			cacheService.getMyRank.mockResolvedValue(cachedData);

			// Act
			const result = await service.getMyRank(userId, periodId);

			// Assert
			expect(result).toEqual(cachedData);
			expect(cacheService.getMyRank).toHaveBeenCalledWith(periodId, userId);
			expect(cacheService.getMyRank).toHaveBeenCalledTimes(1);
			// DB 조회가 일어나지 않았는지 확인
			expect(
				userPeriodStatusRepository.findByUserAndPeriod,
			).not.toHaveBeenCalled();
		});

		it("캐시가 없으면 DB에서 조회하고 순위를 계산해야 한다", async () => {
			// Arrange
			const userId = "user-uuid-1";
			const periodId = "period-uuid-1";
			const teamId = "team-uuid-1";

			// 캐시 없음
			cacheService.getMyRank.mockResolvedValue(null);

			// 사용자 상태
			const mockUserStatus: Partial<UserPeriodStatus> = {
				userId,
				periodId,
				teamId,
				totalScore: 42,
				user: {
					name: "홍길동",
					profileUrl: "https://example.com/profile.jpg",
				} as any,
				team: { teamName: "백팀", teamColor: "#FFFFFF" } as any,
			};
			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(
				mockUserStatus as UserPeriodStatus,
			);

			// 팀 내 랭킹 (나는 3번째)
			const mockTeamRankings = [
				{ userId: "user-uuid-2", totalScore: 50 }, // 1등
				{ userId: "user-uuid-3", totalScore: 45 }, // 2등
				{ userId: "user-uuid-1", totalScore: 42 }, // 3등 (나)
			];
			userPeriodStatusRepository.findTeamRanking.mockResolvedValue(
				mockTeamRankings as UserPeriodStatus[],
			);

			// 전체 랭킹 (나는 15번째)
			const mockOverallRankings = [
				...Array.from({ length: 14 }, (_, i) => ({
					userId: `user-uuid-other-${i}`,
					totalScore: 50 + i,
				})),
				{ userId: "user-uuid-1", totalScore: 42 }, // 15등 (나)
			];
			userPeriodStatusRepository.findOverallRanking.mockResolvedValue(
				mockOverallRankings as UserPeriodStatus[],
			);

			// 캐시 저장
			cacheService.setMyRank.mockResolvedValue(undefined);

			// Act
			const result = await service.getMyRank(userId, periodId);

			// Assert
			expect(result.userId).toBe(userId);
			expect(result.rankInTeam).toBe(3);
			expect(result.rankOverall).toBe(15);
			expect(result.totalScore).toBe(42);
			expect(result.teamName).toBe("백팀");

			// 메서드 호출 확인
			expect(cacheService.getMyRank).toHaveBeenCalledWith(periodId, userId);
			expect(
				userPeriodStatusRepository.findByUserAndPeriod,
			).toHaveBeenCalledWith(userId, periodId);
			expect(userPeriodStatusRepository.findTeamRanking).toHaveBeenCalledWith(
				periodId,
				teamId,
				1000,
			);
			expect(
				userPeriodStatusRepository.findOverallRanking,
			).toHaveBeenCalledWith(periodId, 1000);
			expect(cacheService.setMyRank).toHaveBeenCalledWith(
				periodId,
				userId,
				expect.any(Object),
			);
		});

		it("사용자의 기간 정보가 없으면 NotFoundException을 던져야 한다", async () => {
			// Arrange
			const userId = "user-uuid-1";
			const periodId = "period-uuid-1";

			cacheService.getMyRank.mockResolvedValue(null);
			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(null);

			// Act & Assert
			await expect(service.getMyRank(userId, periodId)).rejects.toThrow(
				NotFoundException,
			);
			await expect(service.getMyRank(userId, periodId)).rejects.toThrow(
				"해당 사용자의 정복전 기간 정보를 찾을 수 없습니다.",
			);

			// getUserPeriodStatus에서 예외가 발생하므로 ranking 조회는 호출되지 않음
			expect(userPeriodStatusRepository.findTeamRanking).not.toHaveBeenCalled();
			expect(
				userPeriodStatusRepository.findOverallRanking,
			).not.toHaveBeenCalled();
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// 기간 전환 메서드 (Period Transition Methods)
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("completePeriod", () => {
		it("정복전 기간을 성공적으로 종료하고 승리 팀을 결정해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";
			const whiteTeamId = "team-uuid-white";
			const blueTeamId = "team-uuid-blue";

			const mockPeriod = { id: periodId, status: "active" };
			conquestPeriodRepository.findById.mockResolvedValue(mockPeriod as any);

			// 백팀이 8개, 청팀이 5개 구역 점령
			const mockZoneStatuses = [
				...Array.from({ length: 8 }, (_, i) => ({
					zoneId: i + 1,
					leadingTeamId: whiteTeamId,
				})),
				...Array.from({ length: 5 }, (_, i) => ({
					zoneId: i + 9,
					leadingTeamId: blueTeamId,
				})),
				{ zoneId: 14, leadingTeamId: null }, // 경합 구역
				{ zoneId: 15, leadingTeamId: null }, // 경합 구역
			];
			zoneConquestStatusRepository.findAllByPeriod.mockResolvedValue(
				mockZoneStatuses as any,
			);

			conquestPeriodRepository.update.mockResolvedValue(undefined);

			// 승리 팀 멤버 조회
			const mockWinningMembers = [
				{ userId: "user-1" },
				{ userId: "user-2" },
				{ userId: "user-3" },
			];
			userPeriodStatusRepository.findTeamRanking.mockResolvedValue(
				mockWinningMembers as any,
			);

			userRepository.incrementVictoryCount.mockResolvedValue(undefined);

			// Act
			await service.completePeriod(periodId);

			// Assert
			expect(conquestPeriodRepository.findById).toHaveBeenCalledWith(periodId);
			expect(zoneConquestStatusRepository.findAllByPeriod).toHaveBeenCalledWith(
				periodId,
			);
			expect(conquestPeriodRepository.update).toHaveBeenCalledWith(periodId, {
				status: "completed",
				winningTeamId: whiteTeamId, // 백팀이 8개로 승리
			});
			expect(userPeriodStatusRepository.findTeamRanking).toHaveBeenCalledWith(
				periodId,
				whiteTeamId,
				10000,
			);
			expect(userRepository.incrementVictoryCount).toHaveBeenCalledWith([
				"user-1",
				"user-2",
				"user-3",
			]);
		});

		it("기간을 찾을 수 없으면 NotFoundException을 던져야 한다", async () => {
			// Arrange
			const periodId = "nonexistent-period";
			conquestPeriodRepository.findById.mockResolvedValue(null);

			// Act & Assert
			await expect(service.completePeriod(periodId)).rejects.toThrow(
				NotFoundException,
			);
			await expect(service.completePeriod(periodId)).rejects.toThrow(
				"정복전 기간을 찾을 수 없습니다.",
			);

			// 기간을 찾지 못했으므로 후속 작업이 실행되지 않음
			expect(
				zoneConquestStatusRepository.findAllByPeriod,
			).not.toHaveBeenCalled();
			expect(conquestPeriodRepository.update).not.toHaveBeenCalled();
		});
	});

	describe("createRankSnapshots", () => {
		it("랭킹 스냅샷을 정상적으로 생성하고 저장해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";
			const winningTeamId = "team-uuid-white";

			const mockPeriod = {
				id: periodId,
				winningTeamId,
				status: "completed",
			};
			conquestPeriodRepository.findById.mockResolvedValue(mockPeriod as any);

			// 5명의 사용자 (3명 백팀, 2명 청팀)
			const mockUserStatuses = [
				{
					userId: "user-1",
					teamId: winningTeamId,
					totalScore: 100,
				}, // 전체 1등, 팀 1등
				{
					userId: "user-2",
					teamId: "team-uuid-blue",
					totalScore: 90,
				}, // 전체 2등, 팀 1등
				{
					userId: "user-3",
					teamId: winningTeamId,
					totalScore: 80,
				}, // 전체 3등, 팀 2등
				{
					userId: "user-4",
					teamId: "team-uuid-blue",
					totalScore: 70,
				}, // 전체 4등, 팀 2등
				{
					userId: "user-5",
					teamId: winningTeamId,
					totalScore: 60,
				}, // 전체 5등, 팀 3등
			];
			userPeriodStatusRepository.findAllByPeriod.mockResolvedValue(
				mockUserStatuses as any,
			);

			// 승리 팀이 점령한 구역 수
			const mockConqueredZones = [
				{ zoneId: 1 },
				{ zoneId: 2 },
				{ zoneId: 3 },
				{ zoneId: 4 },
				{ zoneId: 5 },
				{ zoneId: 6 },
				{ zoneId: 7 },
				{ zoneId: 8 },
			];
			zoneConquestStatusRepository.findByLeadingTeam.mockResolvedValue(
				mockConqueredZones as any,
			);

			rankSnapshotRepository.createMany.mockResolvedValue([] as any);

			// Act
			await service.createRankSnapshots(periodId);

			// Assert
			expect(conquestPeriodRepository.findById).toHaveBeenCalledWith(periodId);
			expect(userPeriodStatusRepository.findAllByPeriod).toHaveBeenCalledWith(
				periodId,
			);
			expect(
				zoneConquestStatusRepository.findByLeadingTeam,
			).toHaveBeenCalledWith(periodId, winningTeamId);

			expect(rankSnapshotRepository.createMany).toHaveBeenCalledTimes(1);

			const savedSnapshots = rankSnapshotRepository.createMany.mock.calls[0][0];
			expect(savedSnapshots).toHaveLength(5);

			// 첫 번째 스냅샷 검증 (전체 1등, 팀 1등)
			expect(savedSnapshots[0]).toMatchObject({
				periodId,
				userId: "user-1",
				teamId: winningTeamId,
				finalScore: 100,
				rankOverall: 1,
				rankInTeam: 1,
				zonesConquered: 8, // 승리 팀
				isTopContributor: true, // 상위 15명
			});

			// 두 번째 스냅샷 검증 (전체 2등, 청팀 1등)
			expect(savedSnapshots[1]).toMatchObject({
				userId: "user-2",
				rankOverall: 2,
				rankInTeam: 1,
				zonesConquered: 0, // 패배 팀
			});
		});

		it("기간을 찾을 수 없으면 NotFoundException을 던져야 한다", async () => {
			// Arrange
			const periodId = "nonexistent-period";
			conquestPeriodRepository.findById.mockResolvedValue(null);

			// Act & Assert
			await expect(service.createRankSnapshots(periodId)).rejects.toThrow(
				NotFoundException,
			);
			await expect(service.createRankSnapshots(periodId)).rejects.toThrow(
				"정복전 기간을 찾을 수 없습니다.",
			);

			// 기간을 찾지 못했으므로 후속 작업이 실행되지 않음
			expect(userPeriodStatusRepository.findAllByPeriod).not.toHaveBeenCalled();
			expect(rankSnapshotRepository.createMany).not.toHaveBeenCalled();
		});
	});

	describe("startNewPeriod", () => {
		it("새로운 정복전 기간을 성공적으로 생성해야 한다", async () => {
			// Arrange
			const mockCreatedPeriod = {
				id: "new-period-uuid",
				weekIndex: 2,
				startDate: new Date("2025-11-10T00:00:00.000Z"),
				endDate: new Date("2025-11-16T23:59:59.999Z"),
				status: "active",
			};
			conquestPeriodRepository.create.mockResolvedValue(
				mockCreatedPeriod as any,
			);

			// Act
			const result = await service.startNewPeriod();

			// Assert
			expect(result).toEqual(mockCreatedPeriod);
			expect(conquestPeriodRepository.create).toHaveBeenCalledTimes(1);

			const createCall = conquestPeriodRepository.create.mock.calls[0][0];
			expect(createCall.status).toBe("active");
			expect(createCall.weekIndex).toBeGreaterThan(0); // weekIndex는 1 이상
			expect(createCall.startDate).toBeInstanceOf(Date);
			expect(createCall.endDate).toBeInstanceOf(Date);
		});

		it("시작일이 00:00:00으로 설정되어야 한다", async () => {
			// Arrange
			const mockCreatedPeriod = {
				id: "new-period-uuid",
				weekIndex: 1,
				startDate: new Date(),
				endDate: new Date(),
				status: "active",
			};
			conquestPeriodRepository.create.mockResolvedValue(
				mockCreatedPeriod as any,
			);

			// Act
			await service.startNewPeriod();

			// Assert
			const createCall = conquestPeriodRepository.create.mock.calls[0][0];
			const startDate = createCall.startDate;

			expect(startDate.getHours()).toBe(0);
			expect(startDate.getMinutes()).toBe(0);
			expect(startDate.getSeconds()).toBe(0);
			expect(startDate.getMilliseconds()).toBe(0);
		});

		it("종료일이 시작일 + 6일 23:59:59.999 (일요일 마지막 순간)이어야 한다", async () => {
			// Arrange
			const mockCreatedPeriod = {
				id: "new-period-uuid",
				weekIndex: 1,
				startDate: new Date(),
				endDate: new Date(),
				status: "active",
			};
			conquestPeriodRepository.create.mockResolvedValue(
				mockCreatedPeriod as any,
			);

			// Act
			await service.startNewPeriod();

			// Assert
			const createCall = conquestPeriodRepository.create.mock.calls[0][0];
			const startDate = createCall.startDate;
			const endDate = createCall.endDate;

			// 종료일은 시작일 + 6일이어야 함
			const expectedEndDate = new Date(startDate);
			expectedEndDate.setDate(expectedEndDate.getDate() + 6);
			expectedEndDate.setHours(23, 59, 59, 999);

			expect(endDate.getTime()).toBe(expectedEndDate.getTime());
			expect(endDate.getHours()).toBe(23);
			expect(endDate.getMinutes()).toBe(59);
			expect(endDate.getSeconds()).toBe(59);
			expect(endDate.getMilliseconds()).toBe(999);
		});
	});

	describe("copyTeamAssignmentsToNewPeriod", () => {
		it("이전 기간의 팀 배정이 새 기간으로 성공적으로 복사되어야 한다", async () => {
			// Arrange
			const oldPeriodId = "old-period-uuid";
			const newPeriodId = "new-period-uuid";

			const mockOldAssignments = [
				{
					userId: "user-1",
					teamId: "team-uuid-white",
					totalScore: 100,
				},
				{
					userId: "user-2",
					teamId: "team-uuid-blue",
					totalScore: 80,
				},
				{
					userId: "user-3",
					teamId: "team-uuid-white",
					totalScore: 60,
				},
				{
					userId: "user-4",
					teamId: "team-uuid-blue",
					totalScore: 40,
				},
			];
			userPeriodStatusRepository.findAllByPeriod.mockResolvedValue(
				mockOldAssignments as any,
			);

			userPeriodStatusRepository.createMany.mockResolvedValue([] as any);

			// Act
			await service.copyTeamAssignmentsToNewPeriod(oldPeriodId, newPeriodId);

			// Assert
			expect(userPeriodStatusRepository.findAllByPeriod).toHaveBeenCalledWith(
				oldPeriodId,
			);
			expect(userPeriodStatusRepository.createMany).toHaveBeenCalledTimes(1);

			const newAssignments =
				userPeriodStatusRepository.createMany.mock.calls[0][0];
			expect(newAssignments).toHaveLength(4);

			// 모든 사용자가 새 기간에 배정되고, 동일한 팀 유지, 점수는 0으로 초기화
			expect(newAssignments[0]).toEqual({
				userId: "user-1",
				periodId: newPeriodId,
				teamId: "team-uuid-white",
				totalScore: 0,
			});

			expect(newAssignments[1]).toEqual({
				userId: "user-2",
				periodId: newPeriodId,
				teamId: "team-uuid-blue",
				totalScore: 0,
			});
		});

		it("이전 기간에 배정이 없으면 경고 후 종료해야 한다", async () => {
			// Arrange
			const oldPeriodId = "old-period-uuid";
			const newPeriodId = "new-period-uuid";

			const consoleWarnSpy = jest
				.spyOn(console, "warn")
				.mockImplementation(() => {});

			userPeriodStatusRepository.findAllByPeriod.mockResolvedValue([]);

			// Act
			await service.copyTeamAssignmentsToNewPeriod(oldPeriodId, newPeriodId);

			// Assert
			expect(userPeriodStatusRepository.findAllByPeriod).toHaveBeenCalledWith(
				oldPeriodId,
			);
			expect(consoleWarnSpy).toHaveBeenCalledWith(
				`No user assignments found for period ${oldPeriodId}. Skipping team copy.`,
			);
			expect(userPeriodStatusRepository.createMany).not.toHaveBeenCalled();

			consoleWarnSpy.mockRestore();
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// 지도 및 히스토리 메서드 (Map & History Methods)
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("getMyMap", () => {
		it("내 정복 지도를 성공적으로 조회해야 한다", async () => {
			// Arrange
			const userId = "user-uuid-1";
			const periodId = "period-uuid-1";

			const mockPeriodUserMap = {
				periodId,
				userId,
				mapImageUrl: "https://example.com/map.png",
				mapImageKey: "maps/period-1/user-1.png",
				createdAt: new Date("2025-11-10"),
			};
			periodUserMapRepository.findByPeriodAndUser.mockResolvedValue(
				mockPeriodUserMap as any,
			);

			const mockPeriod = {
				id: periodId,
				weekIndex: 2,
			};
			conquestPeriodRepository.findById.mockResolvedValue(mockPeriod as any);

			// Act
			const result = await service.getMyMap(userId, periodId);

			// Assert
			expect(result.periodId).toBe(periodId);
			expect(result.weekIndex).toBe(2);
			expect(result.mapImageUrl).toBe("https://example.com/map.png");
		});

		it("지도를 찾을 수 없으면 NotFoundException을 던져야 한다", async () => {
			// Arrange
			const userId = "user-uuid-1";
			const periodId = "period-uuid-1";

			periodUserMapRepository.findByPeriodAndUser.mockResolvedValue(null);

			// Act & Assert
			await expect(service.getMyMap(userId, periodId)).rejects.toThrow(
				NotFoundException,
			);
			await expect(service.getMyMap(userId, periodId)).rejects.toThrow(
				"해당 기간의 지도 이미지를 찾을 수 없습니다.",
			);
		});
	});

	describe("uploadMyMap", () => {
		it("내 정복 지도를 성공적으로 업로드해야 한다", async () => {
			// Arrange
			const userId = "user-uuid-1";
			const periodId = "period-uuid-1";
			const mockFile = {
				buffer: Buffer.from("test"),
				originalname: "map.png",
			} as Express.Multer.File;

			const mockPeriod = {
				id: periodId,
				weekIndex: 2,
			};
			conquestPeriodRepository.findById.mockResolvedValue(mockPeriod as any);

			const mockUserStatus = {
				userId,
				periodId,
				teamId: "team-uuid-1",
			};
			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(
				mockUserStatus as any,
			);

			periodUserMapRepository.findByPeriodAndUser.mockResolvedValue(null);

			const mockUploadResult = {
				url: "https://example.com/map.png",
				key: "maps/period-1/user-1.png",
			};
			storageService.uploadFile.mockResolvedValue(mockUploadResult as any);

			const mockPeriodUserMap = {
				periodId,
				userId,
				mapImageUrl: mockUploadResult.url,
				mapImageKey: mockUploadResult.key,
				createdAt: new Date(),
			};
			periodUserMapRepository.create.mockResolvedValue(
				mockPeriodUserMap as any,
			);

			// Act
			const result = await service.uploadMyMap(userId, periodId, mockFile);

			// Assert
			expect(result.mapImageUrl).toBe("https://example.com/map.png");
			expect(storageService.uploadFile).toHaveBeenCalledWith(
				mockFile,
				`maps/${periodId}/`,
			);
		});

		it("기간을 찾을 수 없으면 NotFoundException을 던져야 한다", async () => {
			// Arrange
			const userId = "user-uuid-1";
			const periodId = "nonexistent-period";
			const mockFile = {} as Express.Multer.File;

			conquestPeriodRepository.findById.mockResolvedValue(null);

			// Act & Assert
			await expect(
				service.uploadMyMap(userId, periodId, mockFile),
			).rejects.toThrow(NotFoundException);
		});

		it("사용자가 해당 주기에 참여하지 않았으면 BadRequestException을 던져야 한다", async () => {
			// Arrange
			const userId = "user-uuid-1";
			const periodId = "period-uuid-1";
			const mockFile = {} as Express.Multer.File;

			const mockPeriod = {
				id: periodId,
				weekIndex: 2,
			};
			conquestPeriodRepository.findById.mockResolvedValue(mockPeriod as any);

			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(null);

			// Act & Assert
			await expect(
				service.uploadMyMap(userId, periodId, mockFile),
			).rejects.toThrow(BadRequestException);
			await expect(
				service.uploadMyMap(userId, periodId, mockFile),
			).rejects.toThrow("해당 주기에 참여하지 않은 사용자입니다.");
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// 팀 통계 메서드 (Team Stats Methods)
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("getTeamStats", () => {
		it("캐시된 데이터가 있으면 캐시에서 반환해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";
			const teamId = "team-uuid-1";
			const cachedData = {
				periodId,
				teamId,
				teamName: "백팀",
				teamColor: "#FFFFFF",
				totalMembers: 50,
				totalScore: 500,
				averageScore: 10,
				zonesConquered: 8,
				zonesLeading: 8,
			};
			cacheService.getTeamStats.mockResolvedValue(cachedData);

			// Act
			const result = await service.getTeamStats(periodId, teamId);

			// Assert
			expect(result).toEqual(cachedData);
			expect(cacheService.getTeamStats).toHaveBeenCalledWith(periodId, teamId);
		});

		it("캐시가 없으면 팀 통계를 계산하여 반환해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";
			const teamId = "team-uuid-1";

			cacheService.getTeamStats.mockResolvedValue(null);

			const mockTeam = {
				id: teamId,
				teamName: "백팀",
				teamColor: "#FFFFFF",
			};
			teamRepository.findOneById.mockResolvedValue(mockTeam as any);

			const mockTeamMembers = [
				{ userId: "user-1", totalScore: 100 },
				{ userId: "user-2", totalScore: 90 },
				{ userId: "user-3", totalScore: 80 },
				{ userId: "user-4", totalScore: 70 },
				{ userId: "user-5", totalScore: 60 },
			];
			userPeriodStatusRepository.findTeamRanking.mockResolvedValue(
				mockTeamMembers as any,
			);

			const mockLeadingZones = [
				{ zoneId: 1 },
				{ zoneId: 2 },
				{ zoneId: 3 },
				{ zoneId: 4 },
				{ zoneId: 5 },
				{ zoneId: 6 },
				{ zoneId: 7 },
				{ zoneId: 8 },
			];
			zoneConquestStatusRepository.findByLeadingTeam.mockResolvedValue(
				mockLeadingZones as any,
			);

			cacheService.setTeamStats.mockResolvedValue(undefined);

			// Act
			const result = await service.getTeamStats(periodId, teamId);

			// Assert
			expect(result.totalMembers).toBe(5);
			expect(result.totalScore).toBe(400); // 100+90+80+70+60
			expect(result.averageScore).toBe(80); // 400/5
			expect(result.zonesConquered).toBe(8);
			expect(result.zonesLeading).toBe(8);
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// 헬퍼 메서드 (Helper Methods)
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("syncZoneConquestStatus", () => {
		it("zone_team_score 기반으로 zone_conquest_status를 동기화해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";

			const mockZones = [
				{ id: 1, zoneName: "구역1" },
				{ id: 2, zoneName: "구역2" },
			];
			zoneService.getAllZones.mockResolvedValue(mockZones as any);

			// 구역1: 백팀이 선두 (50 > 30)
			const mockZone1Scores = [
				{ teamId: "team-uuid-1", totalScore: 50 },
				{ teamId: "team-uuid-2", totalScore: 30 },
			];

			// 구역2: 동점 (20 = 20)
			const mockZone2Scores = [
				{ teamId: "team-uuid-1", totalScore: 20 },
				{ teamId: "team-uuid-2", totalScore: 20 },
			];

			zoneTeamScoreRepository.findZoneScoresByPeriod
				.mockResolvedValueOnce(mockZone1Scores as any)
				.mockResolvedValueOnce(mockZone2Scores as any);

			zoneConquestStatusRepository.upsert.mockResolvedValue(undefined);

			// Act
			await service.syncZoneConquestStatus(periodId);

			// Assert
			expect(zoneService.getAllZones).toHaveBeenCalledTimes(1);
			expect(
				zoneTeamScoreRepository.findZoneScoresByPeriod,
			).toHaveBeenCalledTimes(2);
			expect(zoneConquestStatusRepository.upsert).toHaveBeenCalledTimes(2);

			// 구역1: 백팀이 leadingTeam
			expect(zoneConquestStatusRepository.upsert).toHaveBeenCalledWith({
				periodId,
				zoneId: 1,
				leadingTeamId: "team-uuid-1",
			});

			// 구역2: 동점이므로 null
			expect(zoneConquestStatusRepository.upsert).toHaveBeenCalledWith({
				periodId,
				zoneId: 2,
				leadingTeamId: null,
			});
		});
	});

	describe("syncAllAggregations", () => {
		it("syncZoneConquestStatus를 호출해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";

			const mockZones = [];
			zoneService.getAllZones.mockResolvedValue(mockZones as any);

			zoneConquestStatusRepository.upsert.mockResolvedValue(undefined);

			// Act
			await service.syncAllAggregations(periodId);

			// Assert
			expect(zoneService.getAllZones).toHaveBeenCalledTimes(1);
		});
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// 메인 맵뷰 메서드 (Main Map View Methods)
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("getMainMapView", () => {
		it("메인 맵뷰 정보를 성공적으로 조회해야 한다", async () => {
			// Arrange
			const userId = "user-uuid-1";

			const mockPeriod = {
				id: "period-uuid-1",
				startDate: new Date("2025-11-04"),
				endDate: new Date("2025-11-10T23:59:59.999Z"),
			};
			conquestPeriodRepository.findActivePeriod.mockResolvedValue(
				mockPeriod as any,
			);

			// 팀별 랭킹 (점령 구역 수)
			const mockTeamsRanking = [
				{
					teamId: "team-1",
					teamName: "백팀",
					teamColor: "#FFFFFF",
					conqueredZones: 8,
					rank: 1,
				},
				{
					teamId: "team-2",
					teamName: "청팀",
					teamColor: "#0000FF",
					conqueredZones: 6,
					rank: 2,
				},
			];
			// getTeamsRanking 메서드 mock
			cacheService.getTeamsRanking.mockResolvedValue(mockTeamsRanking);

			// 오늘 사용자가 획득한 점수
			scoreAcquisitionRepository.countByUserPeriodAndDateRange.mockResolvedValue(
				3,
			);

			// Act
			const result = await service.getMainMapView(userId);

			// Assert
			expect(result.teams).toHaveLength(2);
			expect(result.teams[0].teamName).toBe("백팀");
			expect(result.teams[0].conqueredZones).toBe(8);
			expect(result.userDailyScore).toBe(3);
			expect(result.startDate).toEqual(mockPeriod.startDate);
			expect(result.endDate).toEqual(mockPeriod.endDate);
		});

		it("현재 활성 기간이 없으면 NotFoundException을 던져야 한다", async () => {
			// Arrange
			const userId = "user-uuid-1";

			conquestPeriodRepository.findActivePeriod.mockResolvedValue(null);

			// Act & Assert
			await expect(service.getMainMapView(userId)).rejects.toThrow(
				NotFoundException,
			);
			await expect(service.getMainMapView(userId)).rejects.toThrow(
				"현재 진행 중인 정복전 기간을 찾을 수 없습니다.",
			);
		});
	});
});

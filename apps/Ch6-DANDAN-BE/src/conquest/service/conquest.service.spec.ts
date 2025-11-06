import { NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { StorageService } from "@storage/service/storage.service";
import { UserRepository } from "@user/repository/user.repository";
import { ZoneService } from "@zone/service/zone.service";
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
	let _teamRepository: jest.Mocked<TeamRepository>;
	let userPeriodStatusRepository: jest.Mocked<UserPeriodStatusRepository>;
	let zoneConquestStatusRepository: jest.Mocked<ZoneConquestStatusRepository>;
	let zoneTeamScoreRepository: jest.Mocked<ZoneTeamScoreRepository>;
	let rankSnapshotRepository: jest.Mocked<RankSnapshotRepository>;
	let _periodUserMapRepository: jest.Mocked<PeriodUserMapRepository>;
	let userRepository: jest.Mocked<UserRepository>;
	let zoneService: jest.Mocked<ZoneService>;
	let cacheService: jest.Mocked<RedisCacheService>;
	let _storageService: jest.Mocked<StorageService>;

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
			],
		}).compile();

		service = module.get<ConquestService>(ConquestService);
		conquestPeriodRepository = module.get(ConquestPeriodRepository);
		_teamRepository = module.get(TeamRepository);
		userPeriodStatusRepository = module.get(UserPeriodStatusRepository);
		zoneConquestStatusRepository = module.get(ZoneConquestStatusRepository);
		zoneTeamScoreRepository = module.get(ZoneTeamScoreRepository);
		rankSnapshotRepository = module.get(RankSnapshotRepository);
		_periodUserMapRepository = module.get(PeriodUserMapRepository);
		userRepository = module.get(UserRepository);
		zoneService = module.get(ZoneService);
		cacheService = module.get(RedisCacheService);
		_storageService = module.get(StorageService);
	});

	afterEach(() => {
		jest.clearAllMocks();
	});

	describe("getCurrentPeriod", () => {
		it("현재 진행 중인 정복전 기간을 반환해야 한다", async () => {
			// Arrange
			const mockPeriod: Partial<ConquestPeriod> = {
				id: "period-uuid-1",
				weekIndex: 1,
				startDate: new Date("2025-11-04T00:00:00.000Z"),
				endDate: new Date("2025-11-11T00:00:00.000Z"),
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

		it("랭킹에서 사용자를 찾을 수 없으면 순위를 0으로 반환해야 한다", async () => {
			// Arrange
			const userId = "user-uuid-1";
			const periodId = "period-uuid-1";
			const teamId = "team-uuid-1";

			cacheService.getMyRank.mockResolvedValue(null);

			const mockUserStatus: Partial<UserPeriodStatus> = {
				userId,
				periodId,
				teamId,
				totalScore: 0,
				user: { name: "신규유저", profileUrl: null } as any,
				team: { teamName: "백팀", teamColor: "#FFFFFF" } as any,
			};
			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(
				mockUserStatus as UserPeriodStatus,
			);

			// 랭킹에 사용자가 없음 (점수가 0이라 아직 랭킹에 진입하지 못함)
			userPeriodStatusRepository.findTeamRanking.mockResolvedValue([]);
			userPeriodStatusRepository.findOverallRanking.mockResolvedValue([]);

			cacheService.setMyRank.mockResolvedValue(undefined);

			// Act
			const result = await service.getMyRank(userId, periodId);

			// Assert
			// findIndex가 -1을 반환하므로 -1 + 1 = 0
			expect(result.rankInTeam).toBe(0);
			expect(result.rankOverall).toBe(0);
		});
	});

	describe("getZonesConquestStatus", () => {
		it("캐시된 데이터가 있으면 캐시에서 반환해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";
			const cachedData = [
				{
					zoneId: 1,
					zoneName: "구역1",
					zoneOrder: 1,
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

		it("구역이 없으면 빈 배열을 반환해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";

			cacheService.getZoneStatus.mockResolvedValue(null);
			zoneService.getAllZones.mockResolvedValue([]);
			zoneConquestStatusRepository.findAllByPeriod.mockResolvedValue([]);
			zoneTeamScoreRepository.findAllZoneScoresByPeriod.mockResolvedValue([]);
			cacheService.setZoneStatus.mockResolvedValue(undefined);

			// Act
			const result = await service.getZonesConquestStatus(periodId);

			// Assert
			expect(result).toEqual([]);
			expect(cacheService.setZoneStatus).toHaveBeenCalledWith(periodId, []);
		});

		it("정복 상태가 없으면 leadingTeamId가 null이어야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";

			cacheService.getZoneStatus.mockResolvedValue(null);

			const mockZones = [{ id: 1, zoneName: "구역1", zoneOrder: 1 }];
			zoneService.getAllZones.mockResolvedValue(mockZones as any);

			// 정복 상태 없음
			zoneConquestStatusRepository.findAllByPeriod.mockResolvedValue([]);

			// 팀 점수는 있음
			const mockZoneTeamScores = [
				{
					zoneId: 1,
					teamId: "team-uuid-1",
					team: { teamName: "백팀" },
					totalScore: 10,
				},
			];
			zoneTeamScoreRepository.findAllZoneScoresByPeriod.mockResolvedValue(
				mockZoneTeamScores as any,
			);

			cacheService.setZoneStatus.mockResolvedValue(undefined);

			// Act
			const result = await service.getZonesConquestStatus(periodId);

			// Assert
			expect(result).toHaveLength(1);
			expect(result[0].leadingTeamId).toBeNull();
			expect(result[0].leadingTeamName).toBeNull();
			expect(result[0].teamScores).toHaveLength(1);
		});

		it("일부 구역만 점수가 있어도 모든 구역을 반환해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";

			cacheService.getZoneStatus.mockResolvedValue(null);

			// 3개 구역
			const mockZones = [
				{ id: 1, zoneName: "구역1", zoneOrder: 1 },
				{ id: 2, zoneName: "구역2", zoneOrder: 2 },
				{ id: 3, zoneName: "구역3", zoneOrder: 3 },
			];
			zoneService.getAllZones.mockResolvedValue(mockZones as any);

			// 구역1만 정복 상태 있음
			const mockConquestStatuses = [
				{
					zoneId: 1,
					leadingTeamId: "team-uuid-1",
					leadingTeam: { teamName: "백팀" },
				},
			];
			zoneConquestStatusRepository.findAllByPeriod.mockResolvedValue(
				mockConquestStatuses as any,
			);

			// 구역1과 구역2만 점수 있음
			const mockZoneTeamScores = [
				{
					zoneId: 1,
					teamId: "team-uuid-1",
					team: { teamName: "백팀" },
					totalScore: 50,
				},
				{
					zoneId: 2,
					teamId: "team-uuid-1",
					team: { teamName: "백팀" },
					totalScore: 10,
				},
			];
			zoneTeamScoreRepository.findAllZoneScoresByPeriod.mockResolvedValue(
				mockZoneTeamScores as any,
			);

			cacheService.setZoneStatus.mockResolvedValue(undefined);

			// Act
			const result = await service.getZonesConquestStatus(periodId);

			// Assert
			expect(result).toHaveLength(3);
			expect(result[0].zoneId).toBe(1);
			expect(result[0].teamScores).toHaveLength(1);
			expect(result[1].zoneId).toBe(2);
			expect(result[1].teamScores).toHaveLength(1);
			expect(result[1].leadingTeamId).toBeNull(); // 정복 상태 없음
			expect(result[2].zoneId).toBe(3);
			expect(result[2].teamScores).toHaveLength(0); // 점수 없음
			expect(result[2].leadingTeamId).toBeNull();
		});
	});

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

		it("점령한 구역이 없으면 winningTeamId가 null이어야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";

			const mockPeriod = { id: periodId, status: "active" };
			conquestPeriodRepository.findById.mockResolvedValue(mockPeriod as any);

			// 모든 구역이 경합 중
			const mockZoneStatuses = [
				{ zoneId: 1, leadingTeamId: null },
				{ zoneId: 2, leadingTeamId: null },
				{ zoneId: 3, leadingTeamId: null },
			];
			zoneConquestStatusRepository.findAllByPeriod.mockResolvedValue(
				mockZoneStatuses as any,
			);

			conquestPeriodRepository.update.mockResolvedValue(undefined);

			// Act
			await service.completePeriod(periodId);

			// Assert
			expect(conquestPeriodRepository.update).toHaveBeenCalledWith(periodId, {
				status: "completed",
				winningTeamId: null,
			});
			// winningTeamId가 null이므로 승리 카운트 증가 호출되지 않음
			expect(userPeriodStatusRepository.findTeamRanking).not.toHaveBeenCalled();
			expect(userRepository.incrementVictoryCount).not.toHaveBeenCalled();
		});

		it("동점인 경우 먼저 처리된 팀이 승리해야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";
			const whiteTeamId = "team-uuid-white";
			const blueTeamId = "team-uuid-blue";

			const mockPeriod = { id: periodId, status: "active" };
			conquestPeriodRepository.findById.mockResolvedValue(mockPeriod as any);

			// 각 팀이 7개씩 점령 (동점)
			const mockZoneStatuses = [
				...Array.from({ length: 7 }, (_, i) => ({
					zoneId: i + 1,
					leadingTeamId: whiteTeamId,
				})),
				...Array.from({ length: 7 }, (_, i) => ({
					zoneId: i + 8,
					leadingTeamId: blueTeamId,
				})),
			];
			zoneConquestStatusRepository.findAllByPeriod.mockResolvedValue(
				mockZoneStatuses as any,
			);

			conquestPeriodRepository.update.mockResolvedValue(undefined);
			userPeriodStatusRepository.findTeamRanking.mockResolvedValue([]);
			userRepository.incrementVictoryCount.mockResolvedValue(undefined);

			// Act
			await service.completePeriod(periodId);

			// Assert
			// Map iteration 순서에 따라 먼저 처리된 팀이 승리
			// (실제로는 백팀이 먼저 처리될 가능성이 높음)
			expect(conquestPeriodRepository.update).toHaveBeenCalledWith(periodId, {
				status: "completed",
				winningTeamId: expect.any(String),
			});

			// 어느 팀이든 승리 처리가 되었는지 확인
			const updateCall = conquestPeriodRepository.update.mock.calls[0][1];
			expect(updateCall.winningTeamId).not.toBeNull();
		});

		it("구역 상태가 비어있어도 정상적으로 종료되어야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";

			const mockPeriod = { id: periodId, status: "active" };
			conquestPeriodRepository.findById.mockResolvedValue(mockPeriod as any);

			zoneConquestStatusRepository.findAllByPeriod.mockResolvedValue([]);
			conquestPeriodRepository.update.mockResolvedValue(undefined);

			// Act
			await service.completePeriod(periodId);

			// Assert
			expect(conquestPeriodRepository.update).toHaveBeenCalledWith(periodId, {
				status: "completed",
				winningTeamId: null,
			});
		});

		it("승리 팀이 있으면 멤버들의 totalVictoryCount를 증가시켜야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";
			const winningTeamId = "team-uuid-white";

			const mockPeriod = { id: periodId, status: "active" };
			conquestPeriodRepository.findById.mockResolvedValue(mockPeriod as any);

			const mockZoneStatuses = [
				{ zoneId: 1, leadingTeamId: winningTeamId },
				{ zoneId: 2, leadingTeamId: winningTeamId },
				{ zoneId: 3, leadingTeamId: "team-uuid-blue" },
			];
			zoneConquestStatusRepository.findAllByPeriod.mockResolvedValue(
				mockZoneStatuses as any,
			);

			conquestPeriodRepository.update.mockResolvedValue(undefined);

			const mockWinningMembers = [
				{ userId: "user-1" },
				{ userId: "user-2" },
				{ userId: "user-3" },
				{ userId: "user-4" },
				{ userId: "user-5" },
			];
			userPeriodStatusRepository.findTeamRanking.mockResolvedValue(
				mockWinningMembers as any,
			);

			userRepository.incrementVictoryCount.mockResolvedValue(undefined);

			// Act
			await service.completePeriod(periodId);

			// Assert
			expect(userRepository.incrementVictoryCount).toHaveBeenCalledTimes(1);
			expect(userRepository.incrementVictoryCount).toHaveBeenCalledWith([
				"user-1",
				"user-2",
				"user-3",
				"user-4",
				"user-5",
			]);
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

		it("승리 팀이 없으면 zonesConquered가 0이어야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";

			const mockPeriod = {
				id: periodId,
				winningTeamId: null, // 승리 팀 없음
				status: "completed",
			};
			conquestPeriodRepository.findById.mockResolvedValue(mockPeriod as any);

			const mockUserStatuses = [
				{ userId: "user-1", teamId: "team-uuid-white", totalScore: 50 },
				{ userId: "user-2", teamId: "team-uuid-blue", totalScore: 50 },
			];
			userPeriodStatusRepository.findAllByPeriod.mockResolvedValue(
				mockUserStatuses as any,
			);

			rankSnapshotRepository.createMany.mockResolvedValue([] as any);

			// Act
			await service.createRankSnapshots(periodId);

			// Assert
			// winningTeamId가 null이므로 findByLeadingTeam 호출되지 않음
			expect(
				zoneConquestStatusRepository.findByLeadingTeam,
			).not.toHaveBeenCalled();

			const savedSnapshots = rankSnapshotRepository.createMany.mock.calls[0][0];
			expect(savedSnapshots).toHaveLength(2);

			// 모든 사용자의 zonesConquered가 0
			expect(savedSnapshots[0].zonesConquered).toBe(0);
			expect(savedSnapshots[1].zonesConquered).toBe(0);
		});

		it("사용자가 없으면 빈 배열로 스냅샷을 저장하지 않아야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";

			const mockPeriod = {
				id: periodId,
				winningTeamId: "team-uuid-white",
				status: "completed",
			};
			conquestPeriodRepository.findById.mockResolvedValue(mockPeriod as any);

			// 사용자가 없음
			userPeriodStatusRepository.findAllByPeriod.mockResolvedValue([]);

			zoneConquestStatusRepository.findByLeadingTeam.mockResolvedValue([]);
			rankSnapshotRepository.createMany.mockResolvedValue([] as any);

			// Act
			await service.createRankSnapshots(periodId);

			// Assert
			// 사용자가 없으므로 createMany가 호출되지 않음
			expect(rankSnapshotRepository.createMany).not.toHaveBeenCalled();
		});

		it("상위 15명의 isTopContributor 플래그가 올바르게 설정되어야 한다", async () => {
			// Arrange
			const periodId = "period-uuid-1";

			const mockPeriod = {
				id: periodId,
				winningTeamId: "team-uuid-white",
				status: "completed",
			};
			conquestPeriodRepository.findById.mockResolvedValue(mockPeriod as any);

			// 20명의 사용자 생성 (점수 순서대로)
			const mockUserStatuses = Array.from({ length: 20 }, (_, i) => ({
				userId: `user-${i + 1}`,
				teamId: i % 2 === 0 ? "team-uuid-white" : "team-uuid-blue",
				totalScore: 100 - i * 5,
			}));
			userPeriodStatusRepository.findAllByPeriod.mockResolvedValue(
				mockUserStatuses as any,
			);

			zoneConquestStatusRepository.findByLeadingTeam.mockResolvedValue([]);
			rankSnapshotRepository.createMany.mockResolvedValue([] as any);

			// Act
			await service.createRankSnapshots(periodId);

			// Assert
			const savedSnapshots = rankSnapshotRepository.createMany.mock.calls[0][0];
			expect(savedSnapshots).toHaveLength(20);

			// 상위 15명 (인덱스 0~14) 확인
			for (let i = 0; i < 15; i++) {
				expect(savedSnapshots[i].isTopContributor).toBe(true);
				expect(savedSnapshots[i].rankOverall).toBe(i + 1);
			}

			// 나머지 5명 (인덱스 15~19) 확인
			for (let i = 15; i < 20; i++) {
				expect(savedSnapshots[i].isTopContributor).toBe(false);
				expect(savedSnapshots[i].rankOverall).toBe(i + 1);
			}
		});
	});

	describe("startNewPeriod", () => {
		it("새로운 정복전 기간을 성공적으로 생성해야 한다", async () => {
			// Arrange
			const mockCreatedPeriod = {
				id: "new-period-uuid",
				weekIndex: 2,
				startDate: new Date("2025-11-10T00:00:00.000Z"),
				endDate: new Date("2025-11-17T00:00:00.000Z"),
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

		it("종료일이 시작일로부터 정확히 7일 후여야 한다", async () => {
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

			// 시간 차이 계산 (밀리초)
			const diffInMs = endDate.getTime() - startDate.getTime();
			const diffInDays = diffInMs / (1000 * 60 * 60 * 24);

			expect(diffInDays).toBe(7);
		});

		it("초기 상태가 active여야 한다", async () => {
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
			const result = await service.startNewPeriod();

			// Assert
			expect(result.status).toBe("active");

			const createCall = conquestPeriodRepository.create.mock.calls[0][0];
			expect(createCall.status).toBe("active");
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

		it("모든 사용자의 totalScore가 0으로 초기화되어야 한다", async () => {
			// Arrange
			const oldPeriodId = "old-period-uuid";
			const newPeriodId = "new-period-uuid";

			const mockOldAssignments = [
				{
					userId: "user-1",
					teamId: "team-uuid-white",
					totalScore: 999,
				},
				{
					userId: "user-2",
					teamId: "team-uuid-blue",
					totalScore: 888,
				},
			];
			userPeriodStatusRepository.findAllByPeriod.mockResolvedValue(
				mockOldAssignments as any,
			);

			userPeriodStatusRepository.createMany.mockResolvedValue([] as any);

			// Act
			await service.copyTeamAssignmentsToNewPeriod(oldPeriodId, newPeriodId);

			// Assert
			const newAssignments =
				userPeriodStatusRepository.createMany.mock.calls[0][0];

			// 모든 사용자의 totalScore가 0
			newAssignments.forEach((assignment) => {
				expect(assignment.totalScore).toBe(0);
			});
		});

		it("동일한 teamId가 새 기간에도 유지되어야 한다", async () => {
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
			];
			userPeriodStatusRepository.findAllByPeriod.mockResolvedValue(
				mockOldAssignments as any,
			);

			userPeriodStatusRepository.createMany.mockResolvedValue([] as any);

			// Act
			await service.copyTeamAssignmentsToNewPeriod(oldPeriodId, newPeriodId);

			// Assert
			const newAssignments =
				userPeriodStatusRepository.createMany.mock.calls[0][0];

			// 각 사용자의 teamId가 유지됨
			expect(newAssignments[0].userId).toBe("user-1");
			expect(newAssignments[0].teamId).toBe("team-uuid-white");

			expect(newAssignments[1].userId).toBe("user-2");
			expect(newAssignments[1].teamId).toBe("team-uuid-blue");

			expect(newAssignments[2].userId).toBe("user-3");
			expect(newAssignments[2].teamId).toBe("team-uuid-white");
		});
	});
});

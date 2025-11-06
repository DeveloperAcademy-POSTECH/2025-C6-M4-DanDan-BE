// import type { ConquestPeriod } from "@conquest/entity/conquest-period.entity";
// import { UserPeriodStatusRepository } from "@conquest/repository/user-period-status.repository";
// import { ZoneTeamScoreRepository } from "@conquest/repository/zone-team-score.repository";
// import { ConquestService } from "@conquest/service/conquest.service";
// import { ConflictException, NotFoundException } from "@nestjs/common";
// import { EventEmitter2 } from "@nestjs/event-emitter";
// import { Test, TestingModule } from "@nestjs/testing";
// import type { Zone } from "@zone/entity/zone.entity";
// import { ZoneService } from "@zone/service/zone.service";
// import { DataSource } from "typeorm";
// import type { WalkCompletion } from "../entity/walk-completion.entity";
// import { DailyZoneCheckRepository } from "../repository/daily-zone-check.repository";
// import { WalkCompletionRepository } from "../repository/walk-completion.repository";
// import { WalkService } from "./walk.service";
// import { ScoreAcquisitionRepository } from '@/score/repository/score-acquisition.repository';
//
// describe("WalkService", () => {
// 	let service: WalkService;
// 	let walkCompletionRepository: jest.Mocked<WalkCompletionRepository>;
// 	let scoreAcquisitionRepository: jest.Mocked<ScoreAcquisitionRepository>;
// 	let dailyZoneCheckRepository: jest.Mocked<DailyZoneCheckRepository>;
// 	let zoneService: jest.Mocked<ZoneService>;
// 	let conquestService: jest.Mocked<ConquestService>;
// 	let userPeriodStatusRepository: jest.Mocked<UserPeriodStatusRepository>;
// 	let zoneTeamScoreRepository: jest.Mocked<ZoneTeamScoreRepository>;
// 	let dataSource: jest.Mocked<DataSource>;
// 	let eventEmitter: jest.Mocked<EventEmitter2>;
//
// 	beforeEach(async () => {
// 		// Mock Repository & Service 객체 생성
// 		const mockWalkCompletionRepository = {
// 			findByUserZoneAndDate: jest.fn(),
// 			createWalkCompletion: jest.fn(),
// 			findByUserAndPeriod: jest.fn(),
// 			findById: jest.fn(),
// 		};
//
// 		const mockScoreAcquisitionRepository = {
// 			findByWalkCompletionId: jest.fn(),
// 			findByUserAndPeriod: jest.fn(),
// 		};
//
// 		const mockDailyZoneCheckRepository = {
// 			findByUserAndDate: jest.fn(),
// 			findByUserZoneAndDate: jest.fn(),
// 			upsertDailyCheck: jest.fn(),
// 			updateScoreAcquired: jest.fn(),
// 		};
//
// 		const mockZoneService = {
// 			getZoneById: jest.fn(),
// 			getAllZones: jest.fn(),
// 		};
//
// 		const mockConquestService = {
// 			getCurrentPeriod: jest.fn(),
// 			getUserPeriodStatus: jest.fn(),
// 		};
//
// 		const mockUserPeriodStatusRepository = {
// 			findByUserAndPeriod: jest.fn(),
// 		};
//
// 		const mockZoneTeamScoreRepository = {
// 			findByPeriodZoneAndTeam: jest.fn(),
// 		};
//
// 		// Mock DataSource (Transaction)
// 		const mockManager = {
// 			save: jest.fn(),
// 			increment: jest.fn(),
// 			update: jest.fn(),
// 		};
//
// 		const mockDataSource = {
// 			transaction: jest.fn((callback) => callback(mockManager)),
// 			manager: mockManager,
// 		};
//
// 		// Mock EventEmitter
// 		const mockEventEmitter = {
// 			emit: jest.fn(),
// 		};
//
// 		const module: TestingModule = await Test.createTestingModule({
// 			providers: [
// 				WalkService,
// 				{
// 					provide: WalkCompletionRepository,
// 					useValue: mockWalkCompletionRepository,
// 				},
// 				{
// 					provide: ScoreAcquisitionRepository,
// 					useValue: mockScoreAcquisitionRepository,
// 				},
// 				{
// 					provide: DailyZoneCheckRepository,
// 					useValue: mockDailyZoneCheckRepository,
// 				},
// 				{ provide: ZoneService, useValue: mockZoneService },
// 				{ provide: ConquestService, useValue: mockConquestService },
// 				{
// 					provide: UserPeriodStatusRepository,
// 					useValue: mockUserPeriodStatusRepository,
// 				},
// 				{
// 					provide: ZoneTeamScoreRepository,
// 					useValue: mockZoneTeamScoreRepository,
// 				},
// 				{ provide: DataSource, useValue: mockDataSource },
// 				{ provide: EventEmitter2, useValue: mockEventEmitter },
// 			],
// 		}).compile();
//
// 		service = module.get<WalkService>(WalkService);
// 		walkCompletionRepository = module.get(WalkCompletionRepository);
// 		scoreAcquisitionRepository = module.get(ScoreAcquisitionRepository);
// 		dailyZoneCheckRepository = module.get(DailyZoneCheckRepository);
// 		zoneService = module.get(ZoneService);
// 		conquestService = module.get(ConquestService);
// 		userPeriodStatusRepository = module.get(UserPeriodStatusRepository);
// 		zoneTeamScoreRepository = module.get(ZoneTeamScoreRepository);
// 		dataSource = module.get(DataSource);
// 		eventEmitter = module.get(EventEmitter2);
// 	});
//
// 	afterEach(() => {
// 		jest.clearAllMocks();
// 	});
//
// 	describe("completeWalk", () => {
// 		it("산책을 성공적으로 완료해야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockZone: Partial<Zone> = {
// 				id: 1,
// 				zoneName: "구역1",
// 			};
// 			zoneService.getZoneById.mockResolvedValue(mockZone as Zone);
//
// 			const mockPeriod: Partial<ConquestPeriod> = {
// 				id: "period-uuid-1",
// 				weekIndex: 1,
// 				status: "active" as any,
// 			};
// 			conquestService.getCurrentPeriod.mockResolvedValue(
// 				mockPeriod as ConquestPeriod,
// 			);
//
// 			// 중복 체크 - 없음
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(null);
//
// 			walkCompletionRepository.createWalkCompletion.mockResolvedValue(
// 				undefined,
// 			);
// 			dailyZoneCheckRepository.upsertDailyCheck.mockResolvedValue(undefined);
//
// 			// Act
// 			const result = await service.completeWalk(userId, dto);
//
// 			// Assert
// 			expect(result.zoneId).toBe(1);
// 			expect(result.canAcquireScore).toBe(true);
// 			expect(result.message).toBe("산책을 완료했습니다! 점수를 획득하세요.");
//
// 			expect(zoneService.getZoneById).toHaveBeenCalledWith(1);
// 			expect(conquestService.getCurrentPeriod).toHaveBeenCalledTimes(1);
// 			expect(
// 				walkCompletionRepository.findByUserZoneAndDate,
// 			).toHaveBeenCalledWith(userId, 1, today);
// 			expect(
// 				walkCompletionRepository.createWalkCompletion,
// 			).toHaveBeenCalledWith({
// 				userId,
// 				periodId: mockPeriod.id,
// 				zoneId: 1,
// 				completionDate: today,
// 			});
// 			expect(dailyZoneCheckRepository.upsertDailyCheck).toHaveBeenCalledWith({
// 				userId,
// 				zoneId: 1,
// 				checkDate: today,
// 				isCompleted: true,
// 				isScoreAcquired: false,
// 			});
// 		});
//
// 		it("존재하지 않는 구역이면 NotFoundException을 던져야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 999 };
//
// 			zoneService.getZoneById.mockRejectedValue(
// 				new NotFoundException("구역을 찾을 수 없습니다."),
// 			);
//
// 			// Act & Assert
// 			await expect(service.completeWalk(userId, dto)).rejects.toThrow(
// 				NotFoundException,
// 			);
//
// 			// Zone 조회 실패 시 후속 작업이 실행되지 않음
// 			expect(conquestService.getCurrentPeriod).not.toHaveBeenCalled();
// 			expect(
// 				walkCompletionRepository.findByUserZoneAndDate,
// 			).not.toHaveBeenCalled();
// 		});
//
// 		it("현재 활성 기간이 없으면 NotFoundException을 던져야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
//
// 			const mockZone: Partial<Zone> = {
// 				id: 1,
// 				zoneName: "구역1",
// 			};
// 			zoneService.getZoneById.mockResolvedValue(mockZone as Zone);
//
// 			conquestService.getCurrentPeriod.mockRejectedValue(
// 				new NotFoundException("현재 진행 중인 정복전 기간을 찾을 수 없습니다."),
// 			);
//
// 			// Act & Assert
// 			await expect(service.completeWalk(userId, dto)).rejects.toThrow(
// 				NotFoundException,
// 			);
// 			await expect(service.completeWalk(userId, dto)).rejects.toThrow(
// 				"현재 진행 중인 정복전 기간을 찾을 수 없습니다.",
// 			);
//
// 			// Period 조회 실패 시 후속 작업이 실행되지 않음
// 			expect(
// 				walkCompletionRepository.findByUserZoneAndDate,
// 			).not.toHaveBeenCalled();
// 		});
//
// 		it("오늘 이미 같은 구역을 완료했으면 ConflictException을 던져야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockZone: Partial<Zone> = {
// 				id: 1,
// 				zoneName: "구역1",
// 			};
// 			zoneService.getZoneById.mockResolvedValue(mockZone as Zone);
//
// 			const mockPeriod: Partial<ConquestPeriod> = {
// 				id: "period-uuid-1",
// 				status: "active" as any,
// 			};
// 			conquestService.getCurrentPeriod.mockResolvedValue(
// 				mockPeriod as ConquestPeriod,
// 			);
//
// 			// 중복 체크 - 이미 존재
// 			const mockExisting: Partial<WalkCompletion> = {
// 				id: "walk-uuid-1",
// 				userId,
// 				zoneId: 1,
// 				completionDate: today,
// 			};
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(
// 				mockExisting as WalkCompletion,
// 			);
//
// 			// Act & Assert
// 			await expect(service.completeWalk(userId, dto)).rejects.toThrow(
// 				ConflictException,
// 			);
// 			await expect(service.completeWalk(userId, dto)).rejects.toThrow(
// 				"오늘 이미 해당 구역의 산책을 완료했습니다.",
// 			);
//
// 			// 중복 체크 실패 시 생성 작업이 실행되지 않음
// 			expect(
// 				walkCompletionRepository.createWalkCompletion,
// 			).not.toHaveBeenCalled();
// 			expect(dailyZoneCheckRepository.upsertDailyCheck).not.toHaveBeenCalled();
// 		});
//
// 		it("WalkCompletion 생성이 정확히 호출되어야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 5 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockZone: Partial<Zone> = { id: 5, zoneName: "구역5" };
// 			zoneService.getZoneById.mockResolvedValue(mockZone as Zone);
//
// 			const mockPeriod: Partial<ConquestPeriod> = {
// 				id: "period-uuid-abc",
// 				status: "active" as any,
// 			};
// 			conquestService.getCurrentPeriod.mockResolvedValue(
// 				mockPeriod as ConquestPeriod,
// 			);
//
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(null);
// 			walkCompletionRepository.createWalkCompletion.mockResolvedValue(
// 				undefined,
// 			);
// 			dailyZoneCheckRepository.upsertDailyCheck.mockResolvedValue(undefined);
//
// 			// Act
// 			await service.completeWalk(userId, dto);
//
// 			// Assert
// 			expect(
// 				walkCompletionRepository.createWalkCompletion,
// 			).toHaveBeenCalledTimes(1);
// 			expect(
// 				walkCompletionRepository.createWalkCompletion,
// 			).toHaveBeenCalledWith({
// 				userId,
// 				periodId: "period-uuid-abc",
// 				zoneId: 5,
// 				completionDate: today,
// 			});
// 		});
//
// 		it("DailyZoneCheck 업데이트가 정확히 호출되어야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 3 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockZone: Partial<Zone> = { id: 3, zoneName: "구역3" };
// 			zoneService.getZoneById.mockResolvedValue(mockZone as Zone);
//
// 			const mockPeriod: Partial<ConquestPeriod> = {
// 				id: "period-uuid-1",
// 				status: "active" as any,
// 			};
// 			conquestService.getCurrentPeriod.mockResolvedValue(
// 				mockPeriod as ConquestPeriod,
// 			);
//
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(null);
// 			walkCompletionRepository.createWalkCompletion.mockResolvedValue(
// 				undefined,
// 			);
// 			dailyZoneCheckRepository.upsertDailyCheck.mockResolvedValue(undefined);
//
// 			// Act
// 			await service.completeWalk(userId, dto);
//
// 			// Assert
// 			expect(dailyZoneCheckRepository.upsertDailyCheck).toHaveBeenCalledTimes(
// 				1,
// 			);
// 			expect(dailyZoneCheckRepository.upsertDailyCheck).toHaveBeenCalledWith({
// 				userId,
// 				zoneId: 3,
// 				checkDate: today,
// 				isCompleted: true,
// 				isScoreAcquired: false,
// 			});
// 		});
//
// 		it("응답 메시지가 정확해야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
//
// 			const mockZone: Partial<Zone> = { id: 1, zoneName: "구역1" };
// 			zoneService.getZoneById.mockResolvedValue(mockZone as Zone);
//
// 			const mockPeriod: Partial<ConquestPeriod> = {
// 				id: "period-uuid-1",
// 				status: "active" as any,
// 			};
// 			conquestService.getCurrentPeriod.mockResolvedValue(
// 				mockPeriod as ConquestPeriod,
// 			);
//
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(null);
// 			walkCompletionRepository.createWalkCompletion.mockResolvedValue(
// 				undefined,
// 			);
// 			dailyZoneCheckRepository.upsertDailyCheck.mockResolvedValue(undefined);
//
// 			// Act
// 			const result = await service.completeWalk(userId, dto);
//
// 			// Assert
// 			expect(result).toEqual({
// 				zoneId: 1,
// 				canAcquireScore: true,
// 				message: "산책을 완료했습니다! 점수를 획득하세요.",
// 			});
// 		});
// 	});
//
// 	describe("getDailyCheck", () => {
// 		it("일부 구역 완료/점수 획득한 상태에서 정확한 통계를 반환해야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
// 			const todayStr = today.toISOString().split("T")[0];
//
// 			// 15개 구역 데이터
// 			const mockZones = Array.from({ length: 15 }, (_, i) => ({
// 				id: i + 1,
// 				zoneName: `구역${i + 1}`,
// 				zoneOrder: i + 1,
// 			}));
// 			zoneService.getAllZones.mockResolvedValue(mockZones as any);
//
// 			// 5개 구역 완료, 3개 점수 획득
// 			const mockDailyChecks = [
// 				{
// 					zoneId: 1,
// 					isCompleted: true,
// 					isScoreAcquired: true,
// 				},
// 				{
// 					zoneId: 2,
// 					isCompleted: true,
// 					isScoreAcquired: true,
// 				},
// 				{
// 					zoneId: 3,
// 					isCompleted: true,
// 					isScoreAcquired: true,
// 				},
// 				{
// 					zoneId: 4,
// 					isCompleted: true,
// 					isScoreAcquired: false,
// 				},
// 				{
// 					zoneId: 5,
// 					isCompleted: true,
// 					isScoreAcquired: false,
// 				},
// 			];
// 			dailyZoneCheckRepository.findByUserAndDate.mockResolvedValue(
// 				mockDailyChecks as any,
// 			);
//
// 			// Act
// 			const result = await service.getDailyCheck(userId);
//
// 			// Assert
// 			expect(result.date).toBe(todayStr);
// 			expect(result.zones).toHaveLength(15);
// 			expect(result.stats.completed).toBe(5);
// 			expect(result.stats.scoreAcquired).toBe(3);
// 			expect(result.stats.remaining).toBe(10);
// 			expect(result.stats.total).toBe(15);
//
// 			// 점수 획득 가능한 구역 확인 (구역 4, 5)
// 			const canAcquireZones = result.zones.filter((z) => z.canAcquireScore);
// 			expect(canAcquireZones).toHaveLength(2);
// 			expect(canAcquireZones[0].zoneId).toBe(4);
// 			expect(canAcquireZones[1].zoneId).toBe(5);
//
// 			expect(zoneService.getAllZones).toHaveBeenCalledTimes(1);
// 			expect(dailyZoneCheckRepository.findByUserAndDate).toHaveBeenCalledWith(
// 				userId,
// 				today,
// 			);
// 		});
//
// 		it("모든 구역 미완료 상태를 정확히 처리해야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockZones = Array.from({ length: 15 }, (_, i) => ({
// 				id: i + 1,
// 				zoneName: `구역${i + 1}`,
// 				zoneOrder: i + 1,
// 			}));
// 			zoneService.getAllZones.mockResolvedValue(mockZones as any);
//
// 			// DailyCheck 없음 (모두 미완료)
// 			dailyZoneCheckRepository.findByUserAndDate.mockResolvedValue([]);
//
// 			// Act
// 			const result = await service.getDailyCheck(userId);
//
// 			// Assert
// 			expect(result.zones).toHaveLength(15);
// 			expect(result.stats.completed).toBe(0);
// 			expect(result.stats.scoreAcquired).toBe(0);
// 			expect(result.stats.remaining).toBe(15);
// 			expect(result.stats.total).toBe(15);
//
// 			// 모든 구역이 미완료 상태
// 			result.zones.forEach((zone) => {
// 				expect(zone.isCompleted).toBe(false);
// 				expect(zone.isScoreAcquired).toBe(false);
// 				expect(zone.canAcquireScore).toBe(false);
// 			});
// 		});
//
// 		it("모든 구역 완료 상태를 정확히 처리해야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockZones = Array.from({ length: 15 }, (_, i) => ({
// 				id: i + 1,
// 				zoneName: `구역${i + 1}`,
// 				zoneOrder: i + 1,
// 			}));
// 			zoneService.getAllZones.mockResolvedValue(mockZones as any);
//
// 			// 15개 구역 모두 완료 및 점수 획득
// 			const mockDailyChecks = Array.from({ length: 15 }, (_, i) => ({
// 				zoneId: i + 1,
// 				isCompleted: true,
// 				isScoreAcquired: true,
// 			}));
// 			dailyZoneCheckRepository.findByUserAndDate.mockResolvedValue(
// 				mockDailyChecks as any,
// 			);
//
// 			// Act
// 			const result = await service.getDailyCheck(userId);
//
// 			// Assert
// 			expect(result.zones).toHaveLength(15);
// 			expect(result.stats.completed).toBe(15);
// 			expect(result.stats.scoreAcquired).toBe(15);
// 			expect(result.stats.remaining).toBe(0);
// 			expect(result.stats.total).toBe(15);
//
// 			// 모든 구역이 완료 및 점수 획득 상태
// 			result.zones.forEach((zone) => {
// 				expect(zone.isCompleted).toBe(true);
// 				expect(zone.isScoreAcquired).toBe(true);
// 				expect(zone.canAcquireScore).toBe(false); // 이미 점수 획득
// 			});
// 		});
//
// 		it("점수 미획득 구역을 정확히 필터링해야 한다 (canAcquireScore=true)", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockZones = Array.from({ length: 15 }, (_, i) => ({
// 				id: i + 1,
// 				zoneName: `구역${i + 1}`,
// 				zoneOrder: i + 1,
// 			}));
// 			zoneService.getAllZones.mockResolvedValue(mockZones as any);
//
// 			// 10개 완료, 7개 점수 획득, 3개 점수 미획득
// 			const mockDailyChecks = [
// 				// 점수 획득 완료 (7개)
// 				...Array.from({ length: 7 }, (_, i) => ({
// 					zoneId: i + 1,
// 					isCompleted: true,
// 					isScoreAcquired: true,
// 				})),
// 				// 점수 미획득 (3개) - 이 구역들은 canAcquireScore = true
// 				...Array.from({ length: 3 }, (_, i) => ({
// 					zoneId: i + 8,
// 					isCompleted: true,
// 					isScoreAcquired: false,
// 				})),
// 			];
// 			dailyZoneCheckRepository.findByUserAndDate.mockResolvedValue(
// 				mockDailyChecks as any,
// 			);
//
// 			// Act
// 			const result = await service.getDailyCheck(userId);
//
// 			// Assert
// 			const canAcquireZones = result.zones.filter((z) => z.canAcquireScore);
// 			expect(canAcquireZones).toHaveLength(3);
// 			expect(canAcquireZones.map((z) => z.zoneId)).toEqual([8, 9, 10]);
//
// 			// canAcquireScore = true인 구역들은 완료했지만 점수 미획득
// 			canAcquireZones.forEach((zone) => {
// 				expect(zone.isCompleted).toBe(true);
// 				expect(zone.isScoreAcquired).toBe(false);
// 				expect(zone.canAcquireScore).toBe(true);
// 			});
// 		});
//
// 		it("날짜 포맷이 YYYY-MM-DD 형식이어야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
// 			const expectedDate = today.toISOString().split("T")[0];
//
// 			const mockZones = Array.from({ length: 15 }, (_, i) => ({
// 				id: i + 1,
// 				zoneName: `구역${i + 1}`,
// 				zoneOrder: i + 1,
// 			}));
// 			zoneService.getAllZones.mockResolvedValue(mockZones as any);
//
// 			dailyZoneCheckRepository.findByUserAndDate.mockResolvedValue([]);
//
// 			// Act
// 			const result = await service.getDailyCheck(userId);
//
// 			// Assert
// 			expect(result.date).toBe(expectedDate);
// 			expect(result.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
// 		});
//
// 		it("통계 정확성을 검증해야 한다 (completed + remaining = 15)", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockZones = Array.from({ length: 15 }, (_, i) => ({
// 				id: i + 1,
// 				zoneName: `구역${i + 1}`,
// 				zoneOrder: i + 1,
// 			}));
// 			zoneService.getAllZones.mockResolvedValue(mockZones as any);
//
// 			// 8개 완료, 5개 점수 획득
// 			const mockDailyChecks = [
// 				...Array.from({ length: 5 }, (_, i) => ({
// 					zoneId: i + 1,
// 					isCompleted: true,
// 					isScoreAcquired: true,
// 				})),
// 				...Array.from({ length: 3 }, (_, i) => ({
// 					zoneId: i + 6,
// 					isCompleted: true,
// 					isScoreAcquired: false,
// 				})),
// 			];
// 			dailyZoneCheckRepository.findByUserAndDate.mockResolvedValue(
// 				mockDailyChecks as any,
// 			);
//
// 			// Act
// 			const result = await service.getDailyCheck(userId);
//
// 			// Assert
// 			expect(result.stats.total).toBe(15);
// 			expect(result.stats.completed + result.stats.remaining).toBe(15);
// 			expect(result.stats.completed).toBe(8);
// 			expect(result.stats.remaining).toBe(7);
// 			expect(result.stats.scoreAcquired).toBe(5);
//
// 			// scoreAcquired는 completed보다 작거나 같아야 함
// 			expect(result.stats.scoreAcquired).toBeLessThanOrEqual(
// 				result.stats.completed,
// 			);
// 		});
// 	});
//
// 	describe("acquireScore", () => {
// 		it("점수 획득을 성공적으로 처리해야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockWalkCompletion = {
// 				id: "walk-uuid-1",
// 				userId,
// 				periodId: "period-uuid-1",
// 				zoneId: 1,
// 				completionDate: today,
// 			};
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(
// 				mockWalkCompletion as any,
// 			);
//
// 			// 중복 체크 - 없음
// 			scoreAcquisitionRepository.findByWalkCompletionId.mockResolvedValue(null);
//
// 			const mockUserPeriodStatus = {
// 				userId,
// 				periodId: "period-uuid-1",
// 				teamId: "team-uuid-white",
// 				totalScore: 10,
// 				firstAcquiredAt: null,
// 			};
// 			userPeriodStatusRepository.findByUserAndPeriod
// 				.mockResolvedValueOnce(mockUserPeriodStatus as any)
// 				.mockResolvedValueOnce({
// 					...mockUserPeriodStatus,
// 					totalScore: 11,
// 				} as any);
//
// 			// ZoneTeamScore 존재
// 			zoneTeamScoreRepository.findByPeriodZoneAndTeam.mockResolvedValue({
// 				id: "zone-team-score-uuid",
// 			} as any);
//
// 			dailyZoneCheckRepository.updateScoreAcquired.mockResolvedValue(undefined);
//
// 			// Act
// 			const result = await service.acquireScore(userId, dto);
//
// 			// Assert
// 			expect(result.points).toBe(1);
// 			expect(result.totalScore).toBe(11);
// 			expect(result.message).toBe("점수를 획득했습니다!");
//
// 			expect(
// 				walkCompletionRepository.findByUserZoneAndDate,
// 			).toHaveBeenCalledWith(userId, 1, today);
// 			expect(
// 				scoreAcquisitionRepository.findByWalkCompletionId,
// 			).toHaveBeenCalledWith(mockWalkCompletion.id);
// 			expect(
// 				userPeriodStatusRepository.findByUserAndPeriod,
// 			).toHaveBeenCalledWith(userId, mockWalkCompletion.periodId);
// 			expect(dataSource.transaction).toHaveBeenCalledTimes(1);
// 			expect(dailyZoneCheckRepository.updateScoreAcquired).toHaveBeenCalledWith(
// 				userId,
// 				1,
// 				today,
// 			);
// 			expect(eventEmitter.emit).toHaveBeenCalledWith("score.acquired", {
// 				userId,
// 				periodId: mockWalkCompletion.periodId,
// 				zoneId: mockWalkCompletion.zoneId,
// 				teamId: mockUserPeriodStatus.teamId,
// 				walkCompletionId: mockWalkCompletion.id,
// 			});
// 		});
//
// 		it("산책 기록이 없으면 NotFoundException을 던져야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
//
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(null);
//
// 			// Act & Assert
// 			await expect(service.acquireScore(userId, dto)).rejects.toThrow(
// 				NotFoundException,
// 			);
// 			await expect(service.acquireScore(userId, dto)).rejects.toThrow(
// 				"오늘 해당 구역의 산책 기록을 찾을 수 없습니다. 먼저 산책을 완료해주세요.",
// 			);
//
// 			// WalkCompletion 조회 실패 시 후속 작업 실행되지 않음
// 			expect(
// 				scoreAcquisitionRepository.findByWalkCompletionId,
// 			).not.toHaveBeenCalled();
// 			expect(dataSource.transaction).not.toHaveBeenCalled();
// 		});
//
// 		it("이미 점수를 획득했으면 ConflictException을 던져야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockWalkCompletion = {
// 				id: "walk-uuid-1",
// 				userId,
// 				periodId: "period-uuid-1",
// 				zoneId: 1,
// 				completionDate: today,
// 			};
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(
// 				mockWalkCompletion as any,
// 			);
//
// 			// 중복 체크 - 이미 존재
// 			scoreAcquisitionRepository.findByWalkCompletionId.mockResolvedValue({
// 				id: "score-uuid-1",
// 			} as any);
//
// 			// Act & Assert
// 			await expect(service.acquireScore(userId, dto)).rejects.toThrow(
// 				ConflictException,
// 			);
// 			await expect(service.acquireScore(userId, dto)).rejects.toThrow(
// 				"이미 점수를 획득한 산책입니다.",
// 			);
//
// 			// 중복 체크 실패 시 트랜잭션 실행되지 않음
// 			expect(dataSource.transaction).not.toHaveBeenCalled();
// 		});
//
// 		it("팀 배정 정보가 없으면 NotFoundException을 던져야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockWalkCompletion = {
// 				id: "walk-uuid-1",
// 				userId,
// 				periodId: "period-uuid-1",
// 				zoneId: 1,
// 				completionDate: today,
// 			};
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(
// 				mockWalkCompletion as any,
// 			);
//
// 			scoreAcquisitionRepository.findByWalkCompletionId.mockResolvedValue(null);
//
// 			// UserPeriodStatus 없음
// 			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(null);
//
// 			// Act & Assert
// 			await expect(service.acquireScore(userId, dto)).rejects.toThrow(
// 				NotFoundException,
// 			);
// 			await expect(service.acquireScore(userId, dto)).rejects.toThrow(
// 				"현재 기간에 팀 배정 정보가 없습니다. 관리자에게 문의해주세요.",
// 			);
//
// 			// UserPeriodStatus 조회 실패 시 트랜잭션 실행되지 않음
// 			expect(dataSource.transaction).not.toHaveBeenCalled();
// 		});
//
// 		it("ScoreAcquisition 생성이 정확히 호출되어야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockWalkCompletion = {
// 				id: "walk-uuid-1",
// 				userId,
// 				periodId: "period-uuid-1",
// 				zoneId: 1,
// 				completionDate: today,
// 			};
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(
// 				mockWalkCompletion as any,
// 			);
//
// 			scoreAcquisitionRepository.findByWalkCompletionId.mockResolvedValue(null);
//
// 			const mockUserPeriodStatus = {
// 				userId,
// 				periodId: "period-uuid-1",
// 				teamId: "team-uuid-white",
// 				totalScore: 10,
// 				firstAcquiredAt: null,
// 			};
// 			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(
// 				mockUserPeriodStatus as any,
// 			);
//
// 			zoneTeamScoreRepository.findByPeriodZoneAndTeam.mockResolvedValue({
// 				id: "zone-team-score-uuid",
// 			} as any);
//
// 			dailyZoneCheckRepository.updateScoreAcquired.mockResolvedValue(undefined);
//
// 			// Act
// 			await service.acquireScore(userId, dto);
//
// 			// Assert
// 			const mockManager = dataSource.manager;
// 			expect(mockManager.save).toHaveBeenCalledWith("ScoreAcquisition", {
// 				userId,
// 				periodId: mockWalkCompletion.periodId,
// 				zoneId: mockWalkCompletion.zoneId,
// 				walkCompletionId: mockWalkCompletion.id,
// 				points: 1,
// 			});
// 		});
//
// 		it("UserPeriodStatus.totalScore 증가가 정확히 호출되어야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockWalkCompletion = {
// 				id: "walk-uuid-1",
// 				userId,
// 				periodId: "period-uuid-1",
// 				zoneId: 1,
// 				completionDate: today,
// 			};
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(
// 				mockWalkCompletion as any,
// 			);
//
// 			scoreAcquisitionRepository.findByWalkCompletionId.mockResolvedValue(null);
//
// 			const mockUserPeriodStatus = {
// 				userId,
// 				periodId: "period-uuid-1",
// 				teamId: "team-uuid-white",
// 				totalScore: 10,
// 				firstAcquiredAt: null,
// 			};
// 			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(
// 				mockUserPeriodStatus as any,
// 			);
//
// 			zoneTeamScoreRepository.findByPeriodZoneAndTeam.mockResolvedValue({
// 				id: "zone-team-score-uuid",
// 			} as any);
//
// 			dailyZoneCheckRepository.updateScoreAcquired.mockResolvedValue(undefined);
//
// 			// Act
// 			await service.acquireScore(userId, dto);
//
// 			// Assert
// 			const mockManager = dataSource.manager;
// 			expect(mockManager.increment).toHaveBeenCalledWith(
// 				"UserPeriodStatus",
// 				{ userId, periodId: mockWalkCompletion.periodId },
// 				"totalScore",
// 				1,
// 			);
// 		});
//
// 		it("UserPeriodStatus.firstAcquiredAt 업데이트가 정확히 호출되어야 한다 (최초 1회)", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockWalkCompletion = {
// 				id: "walk-uuid-1",
// 				userId,
// 				periodId: "period-uuid-1",
// 				zoneId: 1,
// 				completionDate: today,
// 			};
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(
// 				mockWalkCompletion as any,
// 			);
//
// 			scoreAcquisitionRepository.findByWalkCompletionId.mockResolvedValue(null);
//
// 			// firstAcquiredAt이 null인 경우
// 			const mockUserPeriodStatus = {
// 				userId,
// 				periodId: "period-uuid-1",
// 				teamId: "team-uuid-white",
// 				totalScore: 0,
// 				firstAcquiredAt: null,
// 			};
// 			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(
// 				mockUserPeriodStatus as any,
// 			);
//
// 			zoneTeamScoreRepository.findByPeriodZoneAndTeam.mockResolvedValue({
// 				id: "zone-team-score-uuid",
// 			} as any);
//
// 			dailyZoneCheckRepository.updateScoreAcquired.mockResolvedValue(undefined);
//
// 			// Act
// 			await service.acquireScore(userId, dto);
//
// 			// Assert
// 			const mockManager = dataSource.manager;
// 			const mockUpdate = mockManager.update as jest.MockedFunction<
// 				typeof mockManager.update
// 			>;
// 			const updateCalls = mockUpdate.mock.calls.filter(
// 				(call) => call[0] === "UserPeriodStatus",
// 			);
// 			expect(updateCalls.length).toBeGreaterThanOrEqual(1);
//
// 			const firstAcquiredAtUpdate = updateCalls.find(
// 				(call) => (call[2] as any).firstAcquiredAt !== undefined,
// 			);
// 			expect(firstAcquiredAtUpdate).toBeDefined();
// 			expect(firstAcquiredAtUpdate?.[1]).toEqual({
// 				userId,
// 				periodId: mockWalkCompletion.periodId,
// 			});
// 			expect(
// 				(firstAcquiredAtUpdate?.[2] as any).firstAcquiredAt,
// 			).toBeInstanceOf(Date);
// 		});
//
// 		it("UserPeriodStatus.firstAcquiredAt는 이미 설정되어 있으면 업데이트하지 않아야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockWalkCompletion = {
// 				id: "walk-uuid-1",
// 				userId,
// 				periodId: "period-uuid-1",
// 				zoneId: 1,
// 				completionDate: today,
// 			};
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(
// 				mockWalkCompletion as any,
// 			);
//
// 			scoreAcquisitionRepository.findByWalkCompletionId.mockResolvedValue(null);
//
// 			// firstAcquiredAt이 이미 설정된 경우
// 			const mockUserPeriodStatus = {
// 				userId,
// 				periodId: "period-uuid-1",
// 				teamId: "team-uuid-white",
// 				totalScore: 5,
// 				firstAcquiredAt: new Date("2025-11-01T05:00:00Z"),
// 			};
// 			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(
// 				mockUserPeriodStatus as any,
// 			);
//
// 			zoneTeamScoreRepository.findByPeriodZoneAndTeam.mockResolvedValue({
// 				id: "zone-team-score-uuid",
// 			} as any);
//
// 			dailyZoneCheckRepository.updateScoreAcquired.mockResolvedValue(undefined);
//
// 			// Act
// 			await service.acquireScore(userId, dto);
//
// 			// Assert
// 			const mockManager = dataSource.manager;
// 			const mockUpdate = mockManager.update as jest.MockedFunction<
// 				typeof mockManager.update
// 			>;
// 			const updateCalls = mockUpdate.mock.calls.filter(
// 				(call) =>
// 					call[0] === "UserPeriodStatus" &&
// 					(call[2] as any).firstAcquiredAt !== undefined,
// 			);
// 			expect(updateCalls.length).toBe(0);
// 		});
//
// 		it("User.totalScore 증가가 정확히 호출되어야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockWalkCompletion = {
// 				id: "walk-uuid-1",
// 				userId,
// 				periodId: "period-uuid-1",
// 				zoneId: 1,
// 				completionDate: today,
// 			};
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(
// 				mockWalkCompletion as any,
// 			);
//
// 			scoreAcquisitionRepository.findByWalkCompletionId.mockResolvedValue(null);
//
// 			const mockUserPeriodStatus = {
// 				userId,
// 				periodId: "period-uuid-1",
// 				teamId: "team-uuid-white",
// 				totalScore: 10,
// 				firstAcquiredAt: null,
// 			};
// 			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(
// 				mockUserPeriodStatus as any,
// 			);
//
// 			zoneTeamScoreRepository.findByPeriodZoneAndTeam.mockResolvedValue({
// 				id: "zone-team-score-uuid",
// 			} as any);
//
// 			dailyZoneCheckRepository.updateScoreAcquired.mockResolvedValue(undefined);
//
// 			// Act
// 			await service.acquireScore(userId, dto);
//
// 			// Assert
// 			const mockManager = dataSource.manager;
// 			expect(mockManager.increment).toHaveBeenCalledWith(
// 				"User",
// 				{ id: userId },
// 				"totalScore",
// 				1,
// 			);
// 		});
//
// 		it("ZoneTeamScore가 존재하면 increment를 호출해야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockWalkCompletion = {
// 				id: "walk-uuid-1",
// 				userId,
// 				periodId: "period-uuid-1",
// 				zoneId: 1,
// 				completionDate: today,
// 			};
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(
// 				mockWalkCompletion as any,
// 			);
//
// 			scoreAcquisitionRepository.findByWalkCompletionId.mockResolvedValue(null);
//
// 			const mockUserPeriodStatus = {
// 				userId,
// 				periodId: "period-uuid-1",
// 				teamId: "team-uuid-white",
// 				totalScore: 10,
// 				firstAcquiredAt: null,
// 			};
// 			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(
// 				mockUserPeriodStatus as any,
// 			);
//
// 			// ZoneTeamScore 존재
// 			const existingZoneTeamScore = {
// 				id: "zone-team-score-uuid-123",
// 				periodId: "period-uuid-1",
// 				zoneId: 1,
// 				teamId: "team-uuid-white",
// 				totalScore: 10,
// 			};
// 			zoneTeamScoreRepository.findByPeriodZoneAndTeam.mockResolvedValue(
// 				existingZoneTeamScore as any,
// 			);
//
// 			dailyZoneCheckRepository.updateScoreAcquired.mockResolvedValue(undefined);
//
// 			// Act
// 			await service.acquireScore(userId, dto);
//
// 			// Assert
// 			const mockManager = dataSource.manager;
// 			expect(
// 				zoneTeamScoreRepository.findByPeriodZoneAndTeam,
// 			).toHaveBeenCalledWith(
// 				mockWalkCompletion.periodId,
// 				mockWalkCompletion.zoneId,
// 				mockUserPeriodStatus.teamId,
// 			);
// 			expect(mockManager.increment).toHaveBeenCalledWith(
// 				"ZoneTeamScore",
// 				{ id: existingZoneTeamScore.id },
// 				"totalScore",
// 				1,
// 			);
// 			// save는 호출되지 않아야 함 (increment만)
// 			const mockSave = mockManager.save as jest.MockedFunction<
// 				typeof mockManager.save
// 			>;
// 			const zoneTeamScoreSaveCalls = mockSave.mock.calls.filter(
// 				(call) => call[0] === "ZoneTeamScore",
// 			);
// 			expect(zoneTeamScoreSaveCalls.length).toBe(0);
// 		});
//
// 		it("ZoneTeamScore가 없으면 새로 생성해야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockWalkCompletion = {
// 				id: "walk-uuid-1",
// 				userId,
// 				periodId: "period-uuid-1",
// 				zoneId: 1,
// 				completionDate: today,
// 			};
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(
// 				mockWalkCompletion as any,
// 			);
//
// 			scoreAcquisitionRepository.findByWalkCompletionId.mockResolvedValue(null);
//
// 			const mockUserPeriodStatus = {
// 				userId,
// 				periodId: "period-uuid-1",
// 				teamId: "team-uuid-white",
// 				totalScore: 10,
// 				firstAcquiredAt: null,
// 			};
// 			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(
// 				mockUserPeriodStatus as any,
// 			);
//
// 			// ZoneTeamScore 없음
// 			zoneTeamScoreRepository.findByPeriodZoneAndTeam.mockResolvedValue(null);
//
// 			dailyZoneCheckRepository.updateScoreAcquired.mockResolvedValue(undefined);
//
// 			// Act
// 			await service.acquireScore(userId, dto);
//
// 			// Assert
// 			const mockManager = dataSource.manager;
// 			expect(
// 				zoneTeamScoreRepository.findByPeriodZoneAndTeam,
// 			).toHaveBeenCalledWith(
// 				mockWalkCompletion.periodId,
// 				mockWalkCompletion.zoneId,
// 				mockUserPeriodStatus.teamId,
// 			);
//
// 			const mockSave = mockManager.save as jest.MockedFunction<
// 				typeof mockManager.save
// 			>;
// 			const zoneTeamScoreSaveCalls = mockSave.mock.calls.filter(
// 				(call) => call[0] === "ZoneTeamScore",
// 			);
// 			expect(zoneTeamScoreSaveCalls.length).toBe(1);
// 			expect(zoneTeamScoreSaveCalls[0][1]).toEqual({
// 				periodId: mockWalkCompletion.periodId,
// 				zoneId: mockWalkCompletion.zoneId,
// 				teamId: mockUserPeriodStatus.teamId,
// 				totalScore: 1,
// 			});
// 		});
//
// 		it("DailyZoneCheck.isScoreAcquired 업데이트를 호출해야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockWalkCompletion = {
// 				id: "walk-uuid-1",
// 				userId,
// 				periodId: "period-uuid-1",
// 				zoneId: 1,
// 				completionDate: today,
// 			};
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(
// 				mockWalkCompletion as any,
// 			);
//
// 			scoreAcquisitionRepository.findByWalkCompletionId.mockResolvedValue(null);
//
// 			const mockUserPeriodStatus = {
// 				userId,
// 				periodId: "period-uuid-1",
// 				teamId: "team-uuid-white",
// 				totalScore: 10,
// 				firstAcquiredAt: null,
// 			};
// 			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(
// 				mockUserPeriodStatus as any,
// 			);
//
// 			zoneTeamScoreRepository.findByPeriodZoneAndTeam.mockResolvedValue({
// 				id: "zone-team-score-uuid",
// 			} as any);
//
// 			dailyZoneCheckRepository.updateScoreAcquired.mockResolvedValue(undefined);
//
// 			// Act
// 			await service.acquireScore(userId, dto);
//
// 			// Assert
// 			expect(
// 				dailyZoneCheckRepository.updateScoreAcquired,
// 			).toHaveBeenCalledTimes(1);
// 			expect(dailyZoneCheckRepository.updateScoreAcquired).toHaveBeenCalledWith(
// 				userId,
// 				1,
// 				today,
// 			);
// 		});
//
// 		it("score.acquired 이벤트를 발행해야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockWalkCompletion = {
// 				id: "walk-uuid-1",
// 				userId,
// 				periodId: "period-uuid-1",
// 				zoneId: 1,
// 				completionDate: today,
// 			};
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(
// 				mockWalkCompletion as any,
// 			);
//
// 			scoreAcquisitionRepository.findByWalkCompletionId.mockResolvedValue(null);
//
// 			const mockUserPeriodStatus = {
// 				userId,
// 				periodId: "period-uuid-1",
// 				teamId: "team-uuid-white",
// 				totalScore: 10,
// 				firstAcquiredAt: null,
// 			};
// 			userPeriodStatusRepository.findByUserAndPeriod.mockResolvedValue(
// 				mockUserPeriodStatus as any,
// 			);
//
// 			zoneTeamScoreRepository.findByPeriodZoneAndTeam.mockResolvedValue({
// 				id: "zone-team-score-uuid",
// 			} as any);
//
// 			dailyZoneCheckRepository.updateScoreAcquired.mockResolvedValue(undefined);
//
// 			// Act
// 			await service.acquireScore(userId, dto);
//
// 			// Assert
// 			expect(eventEmitter.emit).toHaveBeenCalledTimes(1);
// 			expect(eventEmitter.emit).toHaveBeenCalledWith("score.acquired", {
// 				userId,
// 				periodId: mockWalkCompletion.periodId,
// 				zoneId: mockWalkCompletion.zoneId,
// 				teamId: mockUserPeriodStatus.teamId,
// 				walkCompletionId: mockWalkCompletion.id,
// 			});
// 		});
//
// 		it("응답 DTO를 정확히 반환해야 한다", async () => {
// 			// Arrange
// 			const userId = "user-uuid-1";
// 			const dto = { zoneId: 1 };
// 			const today = new Date();
// 			today.setHours(0, 0, 0, 0);
//
// 			const mockWalkCompletion = {
// 				id: "walk-uuid-1",
// 				userId,
// 				periodId: "period-uuid-1",
// 				zoneId: 1,
// 				completionDate: today,
// 			};
// 			walkCompletionRepository.findByUserZoneAndDate.mockResolvedValue(
// 				mockWalkCompletion as any,
// 			);
//
// 			scoreAcquisitionRepository.findByWalkCompletionId.mockResolvedValue(null);
//
// 			const mockUserPeriodStatus = {
// 				userId,
// 				periodId: "period-uuid-1",
// 				teamId: "team-uuid-white",
// 				totalScore: 10,
// 				firstAcquiredAt: null,
// 			};
//
// 			// 첫 번째 조회: 점수 획득 전
// 			// 두 번째 조회: 점수 획득 후 (totalScore 증가, rankInTeam 설정)
// 			userPeriodStatusRepository.findByUserAndPeriod
// 				.mockResolvedValueOnce(mockUserPeriodStatus as any)
// 				.mockResolvedValueOnce({
// 					...mockUserPeriodStatus,
// 					totalScore: 11,
// 					rankInTeam: 5,
// 				} as any);
//
// 			zoneTeamScoreRepository.findByPeriodZoneAndTeam.mockResolvedValue({
// 				id: "zone-team-score-uuid",
// 			} as any);
//
// 			dailyZoneCheckRepository.updateScoreAcquired.mockResolvedValue(undefined);
//
// 			// Act
// 			const result = await service.acquireScore(userId, dto);
//
// 			// Assert
// 			expect(result).toMatchObject({
// 				points: 1,
// 				totalScore: 11,
// 				rankInTeam: 5,
// 				message: "점수를 획득했습니다!",
// 			});
// 		});
// 	});
// });

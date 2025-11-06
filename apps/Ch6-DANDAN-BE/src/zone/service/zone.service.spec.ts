import { NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import type { Zone } from "../entity/zone.entity";
import { ZoneRepository } from "../repository/zone.repository";
import { ZoneService } from "./zone.service";

describe("ZoneService", () => {
	let service: ZoneService;
	let repository: jest.Mocked<ZoneRepository>;

	beforeEach(async () => {
		// Mock Repository
		const mockRepository = {
			findAllOrderByZoneOrder: jest.fn(),
			findByZoneId: jest.fn(),
		};

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				ZoneService,
				{
					provide: ZoneRepository,
					useValue: mockRepository,
				},
			],
		}).compile();

		service = module.get<ZoneService>(ZoneService);
		repository = module.get(ZoneRepository);
	});

	afterEach(() => {
		jest.clearAllMocks();
	});

	describe("getAllZones", () => {
		it("여러 구역을 조회하고 zoneOrder 오름차순으로 반환해야 한다", async () => {
			// Arrange
			const mockZones: Partial<Zone>[] = [
				{
					id: 1,
					zoneName: "상생숲길 1-4",
					zoneOrder: 1,
					startLatitude: 36.002224,
					startLongitude: 129.315526,
					endLatitude: 36.005124,
					endLongitude: 129.318426,
					distanceKm: 1.5,
					createdAt: new Date("2025-10-16T01:26:00.123Z"),
				},
				{
					id: 2,
					zoneName: "상생숲길 5-8",
					zoneOrder: 2,
					startLatitude: 36.005124,
					startLongitude: 129.318426,
					endLatitude: 36.008024,
					endLongitude: 129.321326,
					distanceKm: 1.2,
					createdAt: new Date("2025-10-16T01:26:00.123Z"),
				},
				{
					id: 3,
					zoneName: "상생숲길 9-12",
					zoneOrder: 3,
					startLatitude: 36.008024,
					startLongitude: 129.321326,
					endLatitude: 36.010924,
					endLongitude: 129.324226,
					distanceKm: 1.3,
					createdAt: new Date("2025-10-16T01:26:00.123Z"),
				},
			];
			repository.findAllOrderByZoneOrder.mockResolvedValue(mockZones as Zone[]);

			// Act
			const result = await service.getAllZones();

			// Assert
			expect(result).toHaveLength(3);
			expect(result[0].id).toBe(1);
			expect(result[0].zoneName).toBe("상생숲길 1-4");
			expect(result[0].zoneOrder).toBe(1);
			expect(result[1].zoneOrder).toBe(2);
			expect(result[2].zoneOrder).toBe(3);
			expect(repository.findAllOrderByZoneOrder).toHaveBeenCalledTimes(1);
		});

		it("구역이 없으면 빈 배열을 반환해야 한다", async () => {
			// Arrange
			repository.findAllOrderByZoneOrder.mockResolvedValue([]);

			// Act
			const result = await service.getAllZones();

			// Assert
			expect(result).toEqual([]);
			expect(result).toHaveLength(0);
			expect(repository.findAllOrderByZoneOrder).toHaveBeenCalledTimes(1);
		});

		it("Zone 엔티티를 ZoneResponseDto로 올바르게 변환해야 한다", async () => {
			// Arrange
			const mockZone: Partial<Zone> = {
				id: 1,
				zoneName: "상생숲길 1-4",
				zoneOrder: 1,
				startLatitude: 36.002224,
				startLongitude: 129.315526,
				endLatitude: 36.005124,
				endLongitude: 129.318426,
				distanceKm: 1.5,
				createdAt: new Date("2025-10-16T01:26:00.123Z"),
			};
			repository.findAllOrderByZoneOrder.mockResolvedValue([mockZone as Zone]);

			// Act
			const result = await service.getAllZones();

			// Assert
			expect(result).toHaveLength(1);
			expect(result[0]).toMatchObject({
				id: 1,
				zoneName: "상생숲길 1-4",
				zoneOrder: 1,
				startLatitude: 36.002224,
				startLongitude: 129.315526,
				endLatitude: 36.005124,
				endLongitude: 129.318426,
				distanceKm: 1.5,
				createdAt: mockZone.createdAt,
			});
		});

		it("GPS 좌표가 null인 구역도 올바르게 처리해야 한다", async () => {
			// Arrange
			const mockZone: Partial<Zone> = {
				id: 2,
				zoneName: "상생숲길 5-8",
				zoneOrder: 2,
				startLatitude: null,
				startLongitude: null,
				endLatitude: null,
				endLongitude: null,
				distanceKm: null,
				createdAt: new Date("2025-10-16T01:26:00.123Z"),
			};
			repository.findAllOrderByZoneOrder.mockResolvedValue([mockZone as Zone]);

			// Act
			const result = await service.getAllZones();

			// Assert
			expect(result).toHaveLength(1);
			expect(result[0].startLatitude).toBeNull();
			expect(result[0].startLongitude).toBeNull();
			expect(result[0].endLatitude).toBeNull();
			expect(result[0].endLongitude).toBeNull();
			expect(result[0].distanceKm).toBeNull();
		});
	});

	describe("getZoneById", () => {
		it("존재하는 구역 ID로 조회하면 ZoneResponseDto를 반환해야 한다", async () => {
			// Arrange
			const mockZone: Partial<Zone> = {
				id: 1,
				zoneName: "상생숲길 1-4",
				zoneOrder: 1,
				startLatitude: 36.002224,
				startLongitude: 129.315526,
				endLatitude: 36.005124,
				endLongitude: 129.318426,
				distanceKm: 1.5,
				createdAt: new Date("2025-10-16T01:26:00.123Z"),
			};
			repository.findByZoneId.mockResolvedValue(mockZone as Zone);

			// Act
			const result = await service.getZoneById(1);

			// Assert
			expect(result.id).toBe(1);
			expect(result.zoneName).toBe("상생숲길 1-4");
			expect(repository.findByZoneId).toHaveBeenCalledWith(1);
			expect(repository.findByZoneId).toHaveBeenCalledTimes(1);
		});

		it("존재하지 않는 구역 ID로 조회하면 NotFoundException을 던져야 한다", async () => {
			// Arrange
			const invalidId = 999;
			repository.findByZoneId.mockResolvedValue(null);

			// Act & Assert
			await expect(service.getZoneById(invalidId)).rejects.toThrow(
				NotFoundException,
			);
			await expect(service.getZoneById(invalidId)).rejects.toThrow(
				"ID 999에 해당하는 구역을 찾을 수 없습니다.",
			);
			expect(repository.findByZoneId).toHaveBeenCalledWith(invalidId);
		});

		it("모든 필드가 ZoneResponseDto로 올바르게 매핑되어야 한다", async () => {
			// Arrange
			const mockZone: Partial<Zone> = {
				id: 5,
				zoneName: "상생숲길 17-20",
				zoneOrder: 5,
				startLatitude: 36.015124,
				startLongitude: 129.330426,
				endLatitude: 36.018024,
				endLongitude: 129.333326,
				distanceKm: 1.8,
				createdAt: new Date("2025-10-16T01:26:00.123Z"),
			};
			repository.findByZoneId.mockResolvedValue(mockZone as Zone);

			// Act
			const result = await service.getZoneById(5);

			// Assert
			expect(result).toMatchObject({
				id: 5,
				zoneName: "상생숲길 17-20",
				zoneOrder: 5,
				startLatitude: 36.015124,
				startLongitude: 129.330426,
				endLatitude: 36.018024,
				endLongitude: 129.333326,
				distanceKm: 1.8,
				createdAt: mockZone.createdAt,
			});
		});

		it("GPS 좌표가 null인 구역도 올바르게 반환해야 한다", async () => {
			// Arrange
			const mockZone: Partial<Zone> = {
				id: 3,
				zoneName: "상생숲길 9-12",
				zoneOrder: 3,
				startLatitude: null,
				startLongitude: null,
				endLatitude: null,
				endLongitude: null,
				distanceKm: null,
				createdAt: new Date("2025-10-16T01:26:00.123Z"),
			};
			repository.findByZoneId.mockResolvedValue(mockZone as Zone);

			// Act
			const result = await service.getZoneById(3);

			// Assert
			expect(result.id).toBe(3);
			expect(result.startLatitude).toBeNull();
			expect(result.startLongitude).toBeNull();
			expect(result.endLatitude).toBeNull();
			expect(result.endLongitude).toBeNull();
			expect(result.distanceKm).toBeNull();
		});

		it("경계값: ID 1 (최솟값)을 조회할 수 있어야 한다", async () => {
			// Arrange
			const mockZone: Partial<Zone> = {
				id: 1,
				zoneName: "상생숲길 1-4",
				zoneOrder: 1,
				startLatitude: 36.002224,
				startLongitude: 129.315526,
				endLatitude: 36.005124,
				endLongitude: 129.318426,
				distanceKm: 1.5,
				createdAt: new Date("2025-10-16T01:26:00.123Z"),
			};
			repository.findByZoneId.mockResolvedValue(mockZone as Zone);

			// Act
			const result = await service.getZoneById(1);

			// Assert
			expect(result.id).toBe(1);
			expect(repository.findByZoneId).toHaveBeenCalledWith(1);
		});

		it("경계값: ID 15 (최댓값)를 조회할 수 있어야 한다", async () => {
			// Arrange
			const mockZone: Partial<Zone> = {
				id: 15,
				zoneName: "상생숲길 57-60",
				zoneOrder: 15,
				startLatitude: 36.042224,
				startLongitude: 129.355526,
				endLatitude: 36.045124,
				endLongitude: 129.358426,
				distanceKm: 1.5,
				createdAt: new Date("2025-10-16T01:26:00.123Z"),
			};
			repository.findByZoneId.mockResolvedValue(mockZone as Zone);

			// Act
			const result = await service.getZoneById(15);

			// Assert
			expect(result.id).toBe(15);
			expect(repository.findByZoneId).toHaveBeenCalledWith(15);
		});

		it("경계값: ID 0으로 조회하면 NotFoundException을 던져야 한다", async () => {
			// Arrange
			repository.findByZoneId.mockResolvedValue(null);

			// Act & Assert
			await expect(service.getZoneById(0)).rejects.toThrow(NotFoundException);
			await expect(service.getZoneById(0)).rejects.toThrow(
				"ID 0에 해당하는 구역을 찾을 수 없습니다.",
			);
		});

		it("경계값: 음수 ID로 조회하면 NotFoundException을 던져야 한다", async () => {
			// Arrange
			repository.findByZoneId.mockResolvedValue(null);

			// Act & Assert
			await expect(service.getZoneById(-1)).rejects.toThrow(NotFoundException);
			await expect(service.getZoneById(-1)).rejects.toThrow(
				"ID -1에 해당하는 구역을 찾을 수 없습니다.",
			);
		});
	});
});

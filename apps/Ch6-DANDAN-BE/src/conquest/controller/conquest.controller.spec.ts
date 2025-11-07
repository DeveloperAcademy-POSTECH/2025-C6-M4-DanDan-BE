import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import type {
	PeriodResultResponseDto,
	TopContributorDto,
	WinningTeamDto,
} from "../dto";
import { ConquestService } from "../service/conquest.service";
import { ConquestController } from "./conquest.controller";

describe("ConquestController", () => {
	let controller: ConquestController;
	let conquestService: jest.Mocked<ConquestService>;

	beforeEach(async () => {
		// Mock ConquestService
		const mockConquestService = {
			getPeriodResult: jest.fn(),
			getLatestCompletedPeriodResult: jest.fn(),
		};

		const module: TestingModule = await Test.createTestingModule({
			controllers: [ConquestController],
			providers: [
				{
					provide: ConquestService,
					useValue: mockConquestService,
				},
			],
		}).compile();

		controller = module.get<ConquestController>(ConquestController);
		conquestService = module.get(ConquestService);
	});

	afterEach(() => {
		jest.clearAllMocks();
	});

	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
	// 게임 주기 결과 조회 (Game Period Results)
	// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

	describe("getLatestCompletedPeriodResult", () => {
		it("가장 최근 완료된 게임주기 결과를 반환해야 한다", async () => {
			// Arrange
			const mockTopContributors: TopContributorDto[] = [
				{
					profileUrl: "https://storage.example.com/profiles/user-1.png",
					rankInTeam: 1,
				},
				{
					profileUrl: "https://storage.example.com/profiles/user-2.png",
					rankInTeam: 2,
				},
				{
					profileUrl: "https://storage.example.com/profiles/user-3.png",
					rankInTeam: 3,
				},
			];

			const mockWinningTeam: WinningTeamDto = {
				teamName: "백팀",
				teamColor: "#FFFFFF",
				conqueredZones: 9,
			};

			const mockResult: PeriodResultResponseDto = {
				winningTeam: mockWinningTeam,
				topContributors: mockTopContributors,
			};

			conquestService.getLatestCompletedPeriodResult.mockResolvedValue(
				mockResult,
			);

			// Act
			const result = await controller.getLatestCompletedPeriodResult();

			// Assert
			expect(result).toEqual(mockResult);
			expect(result.winningTeam.teamName).toBe("백팀");
			expect(result.winningTeam.conqueredZones).toBe(9);
			expect(result.topContributors).toHaveLength(3);
			expect(
				conquestService.getLatestCompletedPeriodResult,
			).toHaveBeenCalledTimes(1);
		});

		it("완료된 주기가 없으면 NotFoundException을 던져야 한다", async () => {
			// Arrange
			conquestService.getLatestCompletedPeriodResult.mockRejectedValue(
				new NotFoundException("완료된 정복전 기간을 찾을 수 없습니다."),
			);

			// Act & Assert
			await expect(controller.getLatestCompletedPeriodResult()).rejects.toThrow(
				NotFoundException,
			);
			await expect(controller.getLatestCompletedPeriodResult()).rejects.toThrow(
				"완료된 정복전 기간을 찾을 수 없습니다.",
			);
			expect(
				conquestService.getLatestCompletedPeriodResult,
			).toHaveBeenCalledTimes(2);
		});
	});

	describe("getPeriodResult", () => {
		const mockPeriodId = "550e8400-e29b-41d4-a716-446655440000";

		it("특정 주기의 결과를 반환해야 한다", async () => {
			// Arrange
			const mockTopContributors: TopContributorDto[] = [
				{
					profileUrl: "https://storage.example.com/profiles/user-1.png",
					rankInTeam: 1,
				},
				{
					profileUrl: "https://storage.example.com/profiles/user-2.png",
					rankInTeam: 2,
				},
			];

			const mockWinningTeam: WinningTeamDto = {
				teamName: "청팀",
				teamColor: "#0000FF",
				conqueredZones: 10,
			};

			const mockResult: PeriodResultResponseDto = {
				winningTeam: mockWinningTeam,
				topContributors: mockTopContributors,
			};

			conquestService.getPeriodResult.mockResolvedValue(mockResult);

			// Act
			const result = await controller.getPeriodResult(mockPeriodId);

			// Assert
			expect(result).toEqual(mockResult);
			expect(result.winningTeam.teamName).toBe("청팀");
			expect(result.winningTeam.conqueredZones).toBe(10);
			expect(result.topContributors).toHaveLength(2);
			expect(conquestService.getPeriodResult).toHaveBeenCalledWith(
				mockPeriodId,
			);
			expect(conquestService.getPeriodResult).toHaveBeenCalledTimes(1);
		});

		it("존재하지 않는 주기면 NotFoundException을 던져야 한다", async () => {
			// Arrange
			conquestService.getPeriodResult.mockRejectedValue(
				new NotFoundException(
					`존재하지 않는 정복전 주기입니다: ${mockPeriodId}`,
				),
			);

			// Act & Assert
			await expect(controller.getPeriodResult(mockPeriodId)).rejects.toThrow(
				NotFoundException,
			);
			await expect(controller.getPeriodResult(mockPeriodId)).rejects.toThrow(
				`존재하지 않는 정복전 주기입니다: ${mockPeriodId}`,
			);
			expect(conquestService.getPeriodResult).toHaveBeenCalledWith(
				mockPeriodId,
			);
			expect(conquestService.getPeriodResult).toHaveBeenCalledTimes(2);
		});

		it("완료되지 않은 주기면 BadRequestException을 던져야 한다", async () => {
			// Arrange
			conquestService.getPeriodResult.mockRejectedValue(
				new BadRequestException(
					"완료되지 않은 주기입니다. 주기가 종료된 후 결과를 조회할 수 있습니다.",
				),
			);

			// Act & Assert
			await expect(controller.getPeriodResult(mockPeriodId)).rejects.toThrow(
				BadRequestException,
			);
			await expect(controller.getPeriodResult(mockPeriodId)).rejects.toThrow(
				"완료되지 않은 주기입니다. 주기가 종료된 후 결과를 조회할 수 있습니다.",
			);
			expect(conquestService.getPeriodResult).toHaveBeenCalledWith(
				mockPeriodId,
			);
			expect(conquestService.getPeriodResult).toHaveBeenCalledTimes(2);
		});
	});
});

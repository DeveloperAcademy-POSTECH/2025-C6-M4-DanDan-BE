import { forwardRef, Inject, Injectable } from "@nestjs/common";
import { UserRepository } from "@user/repository";
import { ConquestService } from "@/conquest/service/conquest.service";
import {
	CurrentWeekActivityDto,
	MyPageResponseDto,
	MyPageUserDto,
} from "../dto/mypage-response.dto";

@Injectable()
export class UserService {
	constructor(
		private readonly userRepository: UserRepository,
		@Inject(forwardRef(() => ConquestService))
		private readonly conquestService: ConquestService,
	) {}

	async findById(id: string) {
		return await this.userRepository.findByIdOrFail(id);
	}

	async updateProfile(
		userId: string,
		updateData: {
			name: string;
			profileData?: {
				profileUrl: string;
				profileImageKey: string;
			};
		},
	) {
		const existingUser = await this.userRepository.findByIdOrFail(userId);
		const updateUser = {
			...existingUser,
			...{
				name: updateData.name,
				profileImageKey: updateData.profileData?.profileImageKey,
				profileUrl: updateData.profileData?.profileUrl,
			},
		};
		return await this.userRepository.update(updateUser);
	}

	/**
	 * 마이페이지 정보 조회
	 * - 유저 정보 (프로필, 총 우승 횟수, 총 점수, 현재 팀)
	 * - 이번주 활동 정보 (이번주 점수, 팀 내 순위, 주차 정보)
	 */
	async getMyPage(userId: string): Promise<MyPageResponseDto> {
		// 1. User 조회
		const user = await this.userRepository.findByIdOrFail(userId);

		// 2. 현재 활성 기간 조회 (try/catch)
		let currentWeekActivity: CurrentWeekActivityDto | null = null;
		let userTeam = "팀 미배정"; // 기본값

		try {
			const currentPeriod = await this.conquestService.getCurrentPeriod();

			// 3. UserPeriodStatus 조회 (팀 정보 포함)
			const userPeriodStatus = await this.conquestService.getUserPeriodStatus(
				userId,
				currentPeriod.id,
			);

			userTeam = userPeriodStatus.team?.teamName || "팀 미배정";

			// 4. 팀 내 순위 조회 (캐싱된 메서드 재사용)
			const myRank = await this.conquestService.getMyRank(
				userId,
				currentPeriod.id,
			);

			// 5. 이번주 활동 정보 구성
			currentWeekActivity = {
				userWeekScore: userPeriodStatus.totalScore,
				ranking: myRank.rankInTeam,
				weekIndex: currentPeriod.weekIndex,
				startDate: currentPeriod.startDate.toISOString(),
				endDate: currentPeriod.endDate.toISOString(),
			};
		} catch (_error) {
			// 현재 진행 중인 기간이 없거나 팀 배정이 안 된 경우
			currentWeekActivity = null;
		}

		// 6. 유저 정보 구성
		const userInfo: MyPageUserDto = {
			profileUrl: user.profileUrl || null,
			userName: user.name,
			userVictoryCnt: user.totalVictoryCount,
			userTotalScore: user.totalScore,
			userTeam,
		};

		// 7. 응답 DTO 생성
		return new MyPageResponseDto({
			user: userInfo,
			currentWeekActivity,
		});
	}
}

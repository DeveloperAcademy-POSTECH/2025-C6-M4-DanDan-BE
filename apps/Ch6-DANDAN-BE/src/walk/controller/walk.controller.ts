import { Controller, Get, Post } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { WalkService } from "../service/walk.service";

@ApiTags("산책")
@Controller("walks")
export class WalkController {
	constructor(private readonly walkService: WalkService) {}

	@Post("complete")
	@ApiOperation({ summary: "산책 완료 기록" })
	async completeWalk() {
		// TODO: 구현 예정
		return {
			success: true,
			message: "산책을 완료했습니다",
			data: null,
		};
	}

	@Get("daily-check")
	@ApiOperation({ summary: "오늘의 산책 체크 상태 조회" })
	async getDailyCheck() {
		// TODO: 구현 예정
		return {
			success: true,
			message: "오늘의 산책 체크 상태를 조회했습니다",
			data: [],
		};
	}

	@Post("score/acquire")
	@ApiOperation({ summary: "점수 획득" })
	async acquireScore() {
		// TODO: 구현 예정
		return {
			success: true,
			message: "점수를 획득했습니다",
			data: null,
		};
	}
}

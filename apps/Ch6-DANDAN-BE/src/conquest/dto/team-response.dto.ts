import { ApiProperty } from "@nestjs/swagger";

/**
 * 팀 응답 DTO
 */
export class TeamDto {
	@ApiProperty({
		description: "팀 ID",
		example: "550e8400-e29b-41d4-a716-446655440000",
	})
	id!: string;

	@ApiProperty({
		description: "팀 이름",
		example: "white",
		enum: ["white", "blue"],
	})
	teamName!: string;

	@ApiProperty({
		description: "팀 색상 (HEX)",
		example: "#FFFFFF",
	})
	teamColor!: string;

	@ApiProperty({
		description: "팀 설명",
		example: "백팀",
	})
	description!: string;
}

// question: 기본 응답 포맷에서 기본 성공과 메시지가 있는데 굳이 필요한가?
export class TeamResponseDto {
	@ApiProperty({
		description: "성공 여부",
		example: true,
	})
	success!: boolean;

	@ApiProperty({
		description: "메시지",
		example: "팀 목록을 조회했습니다",
	})
	message!: string;

	@ApiProperty({
		description: "팀 목록",
		type: [TeamDto],
	})
	data!: TeamDto[];

	constructor(data: TeamDto[]) {
		this.success = true;
		this.message = "팀 목록을 조회했습니다";
		this.data = data;
	}
}

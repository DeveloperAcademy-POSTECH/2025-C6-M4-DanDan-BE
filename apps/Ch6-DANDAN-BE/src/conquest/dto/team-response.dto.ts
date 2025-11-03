import { BaseDto } from "@common/dto";
import { ApiProperty } from "@nestjs/swagger";

/**
 * 팀 응답 DTO
 */
export class TeamDto extends BaseDto {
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

export class TeamResponseDto {
	@ApiProperty({
		description: "팀 목록",
		type: [TeamDto],
	})
	teamList!: TeamDto[];

	constructor(data: TeamDto[]) {
		this.teamList = data;
	}
}

import { ApiProperty } from "@nestjs/swagger";

/**
 * 내 정복 지도 응답 DTO
 */
export class MyMapResponseDto {
	@ApiProperty({
		description: "정복전 기간 ID",
		example: "550e8400-e29b-41d4-a716-446655440000",
	})
	periodId!: string;

	@ApiProperty({
		description: "주차 번호",
		example: 5,
	})
	weekIndex!: number;

	@ApiProperty({
		description: "지도 이미지 URL",
		example: "https://storage.example.com/maps/period123/user456.png",
	})
	mapImageUrl!: string;

	@ApiProperty({
		description: "지도 이미지 S3 키",
		example: "maps/period123/user456.png",
	})
	mapImageKey!: string;

	@ApiProperty({
		description: "생성일시 (ISO 8601)",
		example: "2025-11-03T05:00:00.000Z",
	})
	createdAt!: string;

	constructor(data: {
		periodId: string;
		weekIndex: number;
		mapImageUrl: string;
		mapImageKey: string;
		createdAt: string;
	}) {
		this.periodId = data.periodId;
		this.weekIndex = data.weekIndex;
		this.mapImageUrl = data.mapImageUrl;
		this.mapImageKey = data.mapImageKey;
		this.createdAt = data.createdAt;
	}
}

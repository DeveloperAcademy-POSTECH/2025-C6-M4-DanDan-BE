import { ApiProperty } from "@nestjs/swagger";

/**
 * 정복 지도 업로드 응답 DTO
 */
export class UploadMapResponseDto {
	@ApiProperty({
		description: "정복전 기간 ID",
		example: "123e4567-e89b-12d3-a456-426614174001",
	})
	periodId!: string;

	@ApiProperty({
		description: "주차 번호",
		example: 4,
	})
	weekIndex!: number;

	@ApiProperty({
		description: "업로드된 지도 이미지 URL",
		example: "https://storage.example.com/maps/period-1/user-123.png",
	})
	mapImageUrl!: string;

	@ApiProperty({
		description: "S3 객체 키",
		example: "maps/period-1/user-123.png",
	})
	mapImageKey!: string;

	@ApiProperty({
		description: "업로드 일시 (ISO 8601)",
		type: String,
		example: "2025-11-06T10:30:00.000Z",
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

import { ApiProperty } from "@nestjs/swagger";

/**
 * 단일 파일 업로드 결과 DTO
 */
export class UploadFileDto {
	@ApiProperty({
		description: "S3 객체 키 (파일 식별자)",
		example: "profiles/abc-123-def-456.jpg",
	})
	key!: string;

	@ApiProperty({
		description: "파일 접근 URL",
		example: "http://localhost:8333/dandan-uploads/profiles/abc-123.jpg",
	})
	url!: string;

	@ApiProperty({
		description: "버킷 이름",
		example: "dandan-uploads",
	})
	bucket!: string;

	@ApiProperty({
		description: "ETag (파일 무결성 검증용)",
		example: '"abc123def456"',
		required: false,
	})
	etag?: string;
}

/**
 * 파일 업로드 API 응답 DTO
 */
export class UploadResponseDto {
	@ApiProperty({
		description: "응답 메시지",
		example: "파일 업로드 성공",
	})
	message!: string;

	@ApiProperty({
		description: "업로드된 파일 정보 (단일 또는 배열)",
		oneOf: [
			{ type: "object", $ref: "#/components/schemas/UploadFileDto" },
			{
				type: "array",
				items: { $ref: "#/components/schemas/UploadFileDto" },
			},
		],
	})
	data!: UploadFileDto | UploadFileDto[];
}

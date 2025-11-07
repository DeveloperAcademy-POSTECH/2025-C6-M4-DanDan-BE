import { ApiProperty } from "@nestjs/swagger";

export class ErrorDetailDto {
	@ApiProperty({
		description: "HTTP 상태 코드",
		example: 400,
	})
	statusCode!: number;

	@ApiProperty({
		description: "에러 코드",
		example: "VALIDATION_ERROR",
	})
	error!: string;

	@ApiProperty({
		description: "에러 메시지",
		example: "잘못된 요청입니다.",
	})
	message!: string;
}

export class MetaDto {
	@ApiProperty({
		description: "응답 생성 시각 (ISO 8601)",
		example: "2025-10-16T01:26:00.123Z",
	})
	timestamp!: string;

	@ApiProperty({
		description: "요청 경로",
		example: "/api/v1/user/me",
	})
	path!: string;

	@ApiProperty({
		description: "요청 추적 ID (correlation ID)",
		example: "a5f3c6-e29b-41d4-a716-446655440000",
		required: false,
	})
	requestId?: string;

	@ApiProperty({
		description: "요청 처리 소요 시간 (ms)",
		example: "123",
		required: false,
	})
	durationMs?: Date;

	@ApiProperty({
		description: "API 버전",
		example: "1.0.0",
		required: false,
	})
	version?: string;
}

export class BaseResponseDto<T = any> {
	@ApiProperty({
		description: "요청 성공 여부 (HTTP 2xx: true, 그 외: false)",
		example: true,
	})
	success!: boolean;

	@ApiProperty({
		description: "비즈니스 응답 코드 (OK, ERROR, USER_NOT_FOUND 등)",
		example: "OK",
	})
	code!: string;

	@ApiProperty({
		description: "사람이 읽을 수 있는 응답 메시지",
		example: "요청이 성공적으로 처리되었습니다.",
		required: false,
	})
	message?: string;

	@ApiProperty({ required: false })
	data?: T;

	@ApiProperty({
		description: "에러 상세 정보 (검증 실패 시 필드별 에러 등)",
		type: [ErrorDetailDto],
		required: false,
		default: [],
	})
	errors?: ErrorDetailDto[];

	@ApiProperty({
		description: "응답 메타 정보",
		type: () => MetaDto,
	})
	meta!: MetaDto;
}

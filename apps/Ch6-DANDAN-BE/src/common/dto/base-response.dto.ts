import { ApiProperty } from "@nestjs/swagger";

export class ErrorDetailDto {
	@ApiProperty({
		description: "HTTP 상태 코드",
		example: 400,
	})
	statusCode!: number;

	@ApiProperty({
		description: "에러",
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
	@ApiProperty({ example: "2025-10-16T01:26:00.123Z" })
	timestamp!: string;

	@ApiProperty({ example: "/users/me" })
	path!: string;

	@ApiProperty({ example: "a5f3c6-...", required: false })
	requestId?: string; // 코릴레이션 ID

	@ApiProperty({ example: "1.3.0", required: false })
	version?: string; // 앱 버전(옵션)
}

export class BaseResponseDto<T> {
	@ApiProperty({ example: true })
	success!: boolean; // HTTP 2xx면 true, 그 외 false

	@ApiProperty({ example: "OK" })
	code!: string; // 비즈니스 코드(OK, USER_NOT_FOUND, DUPLICATE_EMAIL 등)

	@ApiProperty({
		example: "요청이 성공적으로 처리되었습니다.",
		required: false,
	})
	message?: string; // 사람용 설명(클라 로직은 code 기준)

	@ApiProperty({ required: false })
	data?: T; // 성공 데이터

	@ApiProperty({ type: ErrorDetailDto, isArray: true, required: false })
	errors?: ErrorDetailDto[]; // 실패 상세(필드 단위 등)

	@ApiProperty({ type: MetaDto })
	meta!: MetaDto; // 공통 메타정보
}

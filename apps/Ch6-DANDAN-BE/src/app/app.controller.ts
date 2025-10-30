import { Public } from "@common/decorator/public.decorator";
import { ApiOkResponseData } from "@common/decorator/swagger-response.decorator";
import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiProperty, ApiTags } from "@nestjs/swagger";
import {
	type StorageRoundTripResult,
	StorageTestService,
} from "@/storage/service/storage-test.service";
import { AppService } from "./app.service";

class DataResponse {
	@ApiProperty({
		description: "응답 메시지",
		type: String,
	})
	message: string;
}

class StorageTestResponse implements StorageRoundTripResult {
	@ApiProperty({ description: "버킷 이름" })
	bucket!: string;

	@ApiProperty({ description: "테스트에 사용된 객체 키" })
	key!: string;

	@ApiProperty({ description: "업로드 결과 ETag", required: false })
	etag?: string;

	@ApiProperty({ description: "헤더에서 확인한 콘텐츠 길이", required: false })
	contentLength?: number;

	@ApiProperty({ description: "S3 엔드포인트" })
	endpoint!: string;

	@ApiProperty({ description: "성공 여부" })
	success!: boolean;

	@ApiProperty({ description: "오류 메시지", required: false })
	error?: string;
}

@ApiTags("앱")
@Controller("app")
@Public()
export class AppController {
	constructor(
		private readonly appService: AppService,
		private readonly storageTestService: StorageTestService,
	) {}

	@Get()
	@ApiOperation({
		summary: "앱 정보 조회",
	})
	@ApiOkResponseData(DataResponse, "app response")
	getData() {
		return this.appService.getData();
	}

	@Get("storage/test")
	@ApiOperation({ summary: "SeaweedFS(S3) 연동 테스트: Put → Head → Delete" })
	@ApiOkResponseData(StorageTestResponse, "storage round-trip result")
	async testStorage() {
		return this.storageTestService.testRoundTrip();
	}
}

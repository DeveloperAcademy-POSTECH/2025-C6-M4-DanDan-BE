import { Public } from "@common/decorator/public.decorator";
import { ApiOkResponseData } from "@common/decorator/swagger-response.decorator";
import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiProperty, ApiTags } from "@nestjs/swagger";
import { AppService } from "./app.service";

class DataResponse {
	@ApiProperty({
		description: "응답 메시지",
		type: String,
	})
	message: string;
}

@ApiTags("앱")
@Controller("app")
@Public()
export class AppController {
	constructor(private readonly appService: AppService) {}

	@Get()
	@ApiOperation({
		summary: "앱 정보 조회",
	})
	@ApiOkResponseData(DataResponse, "app response")
	getData() {
		return this.appService.getData();
	}
}

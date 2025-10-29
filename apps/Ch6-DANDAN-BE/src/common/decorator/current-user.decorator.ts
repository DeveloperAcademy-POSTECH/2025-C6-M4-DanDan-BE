import { createParamDecorator, ExecutionContext } from "@nestjs/common";

// 요청 객체에 JwtAuthGuard가 주입한 user 페이로드를 반환
export const CurrentUser = createParamDecorator(
	(_data: unknown, ctx: ExecutionContext) => {
		const request = ctx.switchToHttp().getRequest();
		return (request as any).user;
	},
);

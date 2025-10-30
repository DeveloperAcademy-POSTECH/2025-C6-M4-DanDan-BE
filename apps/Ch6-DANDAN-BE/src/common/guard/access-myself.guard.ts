import { OWNER_PARAM_KEY } from "@common/decorator/owner-param.decorator";
import {
	CanActivate,
	ExecutionContext,
	ForbiddenException,
	Inject,
	Injectable,
	LoggerService,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";

@Injectable()
export class AccessMyselfGuard implements CanActivate {
	constructor(
		private readonly reflector: Reflector,
		@Inject(WINSTON_MODULE_NEST_PROVIDER)
		private readonly logger: LoggerService,
	) {}

	canActivate(context: ExecutionContext): boolean {
		const req = context.switchToHttp().getRequest();
		const user = req.user; // JwtAuthGuard가 추가함
		const params = req.params;

		const paramKey =
			this.reflector.getAllAndOverride<string>(OWNER_PARAM_KEY, [
				context.getHandler(),
				context.getClass(),
			]) || "userId";

		const targetId = params?.[paramKey];
		const currentUserId = user?.id ?? user?.sub;

		this.logger.debug(
			`access self guard: user=${JSON.stringify(user)},\n params=${JSON.stringify(params)},\n paramKey=${JSON.stringify(paramKey)},\n targetId=${JSON.stringify(targetId)},\n currentUserId=${JSON.stringify(currentUserId)}`,
		);

		if (!targetId) {
			throw new ForbiddenException(
				`요청 경로에 ${paramKey} 파라미터가 필요합니다.`,
			);
		}
		if (!currentUserId) {
			throw new ForbiddenException("인증 사용자 식별자 누락");
		}
		if (String(targetId) !== String(currentUserId)) {
			throw new ForbiddenException("본인만 접근할 수 있습니다.");
		}
		return true;
	}
}

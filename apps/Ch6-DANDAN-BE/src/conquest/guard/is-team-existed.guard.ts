import { GuestRegisterDto } from "@auth/dto/guest-register.dto";
import { TeamRepository } from "@conquest/repository/team.repository";
import {
	BadRequestException,
	CanActivate,
	ExecutionContext,
	Injectable,
	NotFoundException,
} from "@nestjs/common";

@Injectable()
export class IsTeamExistedGuard implements CanActivate {
	constructor(private readonly teamRepo: TeamRepository) {}
	async canActivate(context: ExecutionContext): Promise<boolean> {
		const request = context.switchToHttp().getRequest();
		const dto = request.body as GuestRegisterDto;

		console.debug(
			`IsTeamExistedGuard: request.body =${JSON.stringify(request.body)}`,
		);

		if (!dto.teamId) {
			throw new BadRequestException("팀 ID는 필수입니다.");
		}

		try {
			await this.teamRepo.findOneById(dto.teamId);
			return true;
		} catch (error) {
			if (error instanceof NotFoundException) {
				throw new BadRequestException(
					`존재하지 않는 팀입니다. (teamId: ${dto.teamId})`,
				);
			}
			// 다른 예외는 그대로 전파
			throw error;
		}
	}
}

import {
	CanActivate,
	ExecutionContext,
	Injectable,
	UnauthorizedException,
} from "@nestjs/common";
import { FirebaseAdminService } from "@/auth/firebase-admin.service";

@Injectable()
export class FirebaseAuthGuard implements CanActivate {
	constructor(private readonly admin: FirebaseAdminService) {}

	async canActivate(ctx: ExecutionContext): Promise<boolean> {
		const req = ctx.switchToHttp().getRequest();
		const auth = (req.headers["authorization"] || "") as string;
		const token = auth.startsWith("Bearer ") ? auth.slice(7) : undefined;
		if (!token) throw new UnauthorizedException("Missing Bearer token");
		try {
			const decoded = await this.admin.verifyIdToken(token);
			req.user = { uid: decoded.uid, decodedToken: decoded };
			return true;
		} catch {
			throw new UnauthorizedException("Invalid ID token");
		}
	}
}

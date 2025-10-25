// src/common/interceptors/transform-response.interceptor.ts

import { randomUUID } from "node:crypto";
import {
	CallHandler,
	ExecutionContext,
	Injectable,
	NestInterceptor,
} from "@nestjs/common";
import { map, Observable } from "rxjs";

@Injectable()
export class TransformResponseInterceptor implements NestInterceptor {
	intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
		const started = Date.now();
		const req = context.switchToHttp().getRequest();
		const requestId = req.headers["x-request-id"] || randomUUID();

		return next.handle().pipe(
			map((data) => ({
				success: true,
				code: "OK",
				message: "요청이 성공적으로 처리되었습니다.",
				data,
				errors: [],
				meta: {
					timestamp: new Date().toISOString(),
					path: req.originalUrl ?? req.url,
					requestId,
					durationMs: Date.now() - started,
					version: process.env.APP_VERSION,
				},
			})),
		);
	}
}

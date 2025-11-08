import { RefreshToken } from "@auth/entity/refresh-token.entity";
import { RefreshTokenRepository } from "@auth/repository";
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { TypeOrmModule } from "@nestjs/typeorm";
import { UserModule } from "@user/user.module";
import { ConquestModule } from "@/conquest/conquest.module";
import { StorageModule } from "@/storage/storage.module";
import { AuthController } from "./controller/auth.controller";
import { AuthScheduler } from "./scheduler";
import { AuthService } from "./service/auth.service";

/**
 * Auth Module
 * - 게스트 인증 시스템
 * - JWT 기반 Access/Refresh Token 관리
 * - Repository Pattern 적용으로 TypeORM 의존성 분리
 */
@Module({
	imports: [
		ConfigModule,
		JwtModule, // AppModule에서 global로 등록되어 있으나 타입상 주입을 위해 명시
		TypeOrmModule.forFeature([RefreshToken]),
		UserModule, // UserRepository 사용을 위해 import
		StorageModule,
		ConquestModule, // 팀 배정을 위해 import
	],
	controllers: [AuthController],
	providers: [AuthService, RefreshTokenRepository, AuthScheduler],
	exports: [AuthService],
})
export class AuthModule {}

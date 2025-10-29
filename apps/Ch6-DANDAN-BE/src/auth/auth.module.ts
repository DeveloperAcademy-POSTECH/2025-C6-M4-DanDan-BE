import { RefreshToken } from "@auth/entity/refresh-token.entity";
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "@user/entity/user.entity";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";

@Module({
	imports: [
		ConfigModule,
		JwtModule, // AppModule에서 global로 등록되어 있으나 타입상 주입을 위해 명시
		TypeOrmModule.forFeature([User, RefreshToken]),
	],
	controllers: [AuthController],
	providers: [AuthService],
	exports: [AuthService],
})
export class AuthModule {}

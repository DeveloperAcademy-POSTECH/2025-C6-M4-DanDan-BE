import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "@user/entity/user.entity";
import { UserRepository } from "@user/repository";

/**
 * User Module
 * - 사용자 관리 기능
 * - UserRepository를 export하여 다른 모듈에서 사용 가능하도록 함
 */
@Module({
	imports: [TypeOrmModule.forFeature([User])],
	providers: [UserRepository],
	exports: [UserRepository], // AuthModule에서 사용할 수 있도록 export
})
export class UserModule {}

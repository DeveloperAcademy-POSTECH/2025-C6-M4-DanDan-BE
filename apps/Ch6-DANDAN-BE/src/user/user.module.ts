import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { UserController } from "@user/controller/user.controller";
import { User } from "@user/entity/user.entity";
import { UserRepository } from "@user/repository";
import { UserService } from "@user/service/user.service";
import { ConquestModule } from "@/conquest/conquest.module";
import { ScoreModule } from "@/score/score.module";
import { StorageModule } from "@/storage/storage.module";

/**
 * User Module
 * - 사용자 관리 기능
 * - UserRepository를 export하여 다른 모듈에서 사용 가능하도록 함
 */
@Module({
	imports: [
		TypeOrmModule.forFeature([User]),
		StorageModule,
		ConquestModule, // ConquestService 사용을 위해 import
		ScoreModule, // ScoreAcquisitionRepository 사용을 위해 import
	],
	providers: [UserRepository, UserService],
	controllers: [UserController],
	exports: [UserRepository], // AuthModule에서 사용할 수 있도록 export
})
export class UserModule {}

import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ZoneController } from "./controller/zone.controller";
import { Zone } from "./entity/zone.entity";
import { ZoneRepository } from "./repository/zone.repository";
import { ZoneService } from "./service/zone.service";

@Module({
	imports: [TypeOrmModule.forFeature([Zone])],
	controllers: [ZoneController],
	providers: [ZoneService, ZoneRepository],
	exports: [ZoneService, ZoneRepository],
})
export class ZoneModule {}

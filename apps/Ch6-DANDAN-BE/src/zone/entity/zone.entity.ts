import { GpsEntity } from "@common/entity/gps.entity";
import { ApiProperty } from "@nestjs/swagger";
import {
	Column,
	CreateDateColumn,
	Entity,
	Index,
	PrimaryGeneratedColumn,
} from "typeorm";

//todo: zone color 대한 정보가 필요함

@Entity("zone")
export class Zone extends GpsEntity {
	@ApiProperty({
		description: "구역 ID (1~15)",
		example: 1,
	})
	@PrimaryGeneratedColumn({ comment: "1~15" })
	id!: number;

	@ApiProperty({
		description: "구역명",
		example: "상생숲길 1-4",
	})
	@Column({ type: "varchar", length: 100, comment: "구역명" })
	zoneName: string;

	@ApiProperty({
		description: "표시 순서",
		example: 1,
	})
	@Index()
	@Column({ type: "int", comment: "표시 순서" })
	zoneOrder: number;

	@ApiProperty({
		description: "구간 거리 (km)",
		example: 1.5,
		required: false,
	})
	@Column({
		type: "decimal",
		precision: 6,
		scale: 3,
		nullable: true,
		comment: "구간 거리 (km)",
	})
	distanceKm?: number | null;

	@ApiProperty({
		description: "생성 일시",
		type: String,
	})
	@CreateDateColumn({ type: "timestamptz" })
	createdAt: Date;
}

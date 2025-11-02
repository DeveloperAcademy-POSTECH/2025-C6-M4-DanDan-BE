import { ApiProperty } from "@nestjs/swagger";
import {
	Column,
	Entity,
	Index,
	JoinColumn,
	ManyToOne,
	PrimaryGeneratedColumn,
	UpdateDateColumn,
} from "typeorm";
import { Zone } from "@/zone/entity/zone.entity";
import { ConquestPeriod } from "./conquest-period.entity";
import { Team } from "./team.entity";

@Entity("zone_conquest_status")
@Index(["periodId", "zoneId"], { unique: true })
@Index(["leadingTeamId"])
export class ZoneConquestStatus {
	@ApiProperty({
		description: "구역 정복 상태 ID (UUID)",
		example: "123e4567-e89b-12d3-a456-426614174000",
	})
	@PrimaryGeneratedColumn("uuid")
	id!: string;

	@ApiProperty({
		description: "정복전 기간 ID (FK to conquest_period)",
		example: "123e4567-e89b-12d3-a456-426614174001",
	})
	@Column({ type: "uuid", comment: "FK to conquest_period" })
	periodId: string;

	@ManyToOne(() => ConquestPeriod, { onDelete: "CASCADE" })
	@JoinColumn({ name: "periodId" })
	period!: ConquestPeriod;

	@ApiProperty({
		description: "구역 ID (FK to zone)",
		example: 1,
	})
	@Column({ type: "int", comment: "FK to zone" })
	zoneId: number;

	@ManyToOne(() => Zone)
	@JoinColumn({ name: "zoneId" })
	zone!: Zone;

	@ApiProperty({
		description: "선두 팀 ID (null이면 경합 중 또는 아직 점수 없음)",
		example: "123e4567-e89b-12d3-a456-426614174002",
		required: false,
	})
	@Column({
		type: "uuid",
		nullable: true,
		comment: "null이면 경합 중 또는 아직 점수 없음",
	})
	leadingTeamId?: string | null;

	@ManyToOne(() => Team, { nullable: true })
	@JoinColumn({ name: "leadingTeamId" })
	leadingTeam?: Team | null;

	@ApiProperty({
		description: "수정 일시",
		type: String,
	})
	@UpdateDateColumn({ type: "timestamptz" })
	updatedAt: Date;
}

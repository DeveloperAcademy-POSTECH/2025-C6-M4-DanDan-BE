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

@Entity("zone_team_score")
@Index("idx_zone_team_unique", ["periodId", "zoneId", "teamId"], {
	unique: true,
})
@Index("idx_zone_conquest", ["periodId", "zoneId", "totalScore"])
@Index("idx_zone_team_lookup", ["zoneId", "periodId", "teamId"])
export class ZoneTeamScore {
	@ApiProperty({
		description: "구역 팀 점수 ID (UUID)",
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
		description: "팀 ID (FK to team)",
		example: "123e4567-e89b-12d3-a456-426614174002",
	})
	@Column({ type: "uuid", comment: "FK to team" })
	teamId: string;

	@ManyToOne(() => Team)
	@JoinColumn({ name: "teamId" })
	team!: Team;

	@ApiProperty({
		description: "해당 구역에서 팀 총점",
		example: 156,
		default: 0,
	})
	@Column({ type: "int", default: 0, comment: "해당 구역에서 팀 총점" })
	totalScore: number;

	@ApiProperty({
		description: "수정 일시",
		type: String,
	})
	@UpdateDateColumn({ type: "timestamptz" })
	updatedAt: Date;
}

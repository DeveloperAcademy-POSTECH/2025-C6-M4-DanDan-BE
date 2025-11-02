import { GpsEntity } from "@common/entity/gps.entity";
import { ApiProperty } from "@nestjs/swagger";
import { User } from "@user/entity/user.entity";
import {
	Column,
	Entity,
	Index,
	JoinColumn,
	ManyToOne,
	PrimaryGeneratedColumn,
} from "typeorm";
import { ConquestPeriod } from "@/conquest/entity/conquest-period.entity";

@Entity("walk_completion")
@Index(["userId"])
@Index(["userId", "zoneId", "completionDate"], { unique: true })
@Index("idx_daily_walk", ["userId", "periodId", "zoneId", "completionDate"])
@Index("idx_zone_completion", ["periodId", "zoneId", "completionDate"])
@Index(["completionDate"])
export class WalkCompletion extends GpsEntity {
	@ApiProperty({
		description: "산책 완료 ID (UUID)",
		example: "123e4567-e89b-12d3-a456-426614174000",
	})
	@PrimaryGeneratedColumn("uuid")
	id!: string;

	@ApiProperty({
		description: "사용자 ID (FK to user)",
		example: "123e4567-e89b-12d3-a456-426614174001",
	})
	@Column({ type: "uuid", comment: "FK to user" })
	userId: string;

	@ManyToOne(() => User, { onDelete: "CASCADE" })
	@JoinColumn({ name: "userId" })
	user!: User;

	@ApiProperty({
		description: "정복전 기간 ID (FK to conquest_period)",
		example: "123e4567-e89b-12d3-a456-426614174002",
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

	@ApiProperty({
		description: "완료 일시",
		example: "2025-11-02T14:30:00Z",
	})
	@Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
	completedAt: Date;

	@ApiProperty({
		description: "완료 날짜 (YYYY-MM-DD)",
		example: "2025-11-02",
	})
	@Column({ type: "date", comment: "완료 날짜 (YYYY-MM-DD)" })
	completionDate: Date;
}

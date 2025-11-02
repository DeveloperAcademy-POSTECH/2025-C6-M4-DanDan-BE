import { ApiProperty } from "@nestjs/swagger";
import { User } from "@user/entity/user.entity";
import {
	Column,
	CreateDateColumn,
	Entity,
	Index,
	JoinColumn,
	ManyToOne,
	PrimaryGeneratedColumn,
	UpdateDateColumn,
} from "typeorm";

@Entity("daily_zone_check")
@Index("idx_daily_zone_unique", ["userId", "zoneId", "checkDate"], {
	unique: true,
})
@Index("idx_user_daily", ["userId", "checkDate"])
@Index("idx_user_zone_daily", ["userId", "zoneId", "checkDate"])
export class DailyZoneCheck {
	@ApiProperty({
		description: "일일 구역 체크 ID (UUID)",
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
		description: "구역 ID (FK to zone)",
		example: 1,
	})
	@Column({ type: "int", comment: "FK to zone" })
	zoneId: number;

	@ApiProperty({
		description: "체크 날짜",
		example: "2025-11-02",
	})
	@Column({ type: "date", comment: "체크 날짜" })
	checkDate: Date;

	@ApiProperty({
		description: "산책 완료 여부",
		example: false,
		default: false,
	})
	@Column({ type: "boolean", default: false })
	isCompleted: boolean;

	@ApiProperty({
		description: "점수 획득 여부",
		example: false,
		default: false,
	})
	@Column({ type: "boolean", default: false })
	isScoreAcquired: boolean;

	@ApiProperty({
		description: "생성 일시",
		type: String,
	})
	@CreateDateColumn({ type: "timestamptz" })
	createdAt: Date;

	@ApiProperty({
		description: "수정 일시",
		type: String,
	})
	@UpdateDateColumn({ type: "timestamptz" })
	updatedAt: Date;
}

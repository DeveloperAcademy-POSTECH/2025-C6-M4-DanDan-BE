import { ApiProperty } from "@nestjs/swagger";
import {
	Column,
	CreateDateColumn,
	Entity,
	Index,
	JoinColumn,
	ManyToOne,
	PrimaryGeneratedColumn,
} from "typeorm";
import { User } from "../../user/entity/user.entity";
import { ConquestPeriod } from "./conquest-period.entity";

@Entity("period_user_map")
@Index(["periodId", "userId"], { unique: true })
export class PeriodUserMap {
	@ApiProperty({
		description: "사용자별 지도 ID (UUID)",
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
		description: "사용자 ID (FK to user)",
		example: "123e4567-e89b-12d3-a456-426614174002",
	})
	@Column({ type: "uuid", comment: "FK to user" })
	userId: string;

	@ManyToOne(() => User, { onDelete: "CASCADE" })
	@JoinColumn({ name: "userId" })
	user!: User;

	@ApiProperty({
		description: "S3 지도 이미지 URL",
		example: "https://storage.example.com/maps/period-1/user-123.png",
	})
	@Column({ type: "varchar", length: 255, comment: "S3 지도 이미지 URL" })
	mapImageUrl: string;

	@ApiProperty({
		description: "S3 객체 키",
		example: "maps/period-1/user-123.png",
	})
	@Column({ type: "varchar", length: 255, comment: "S3 객체 키" })
	mapImageKey: string;

	@ApiProperty({
		description: "생성 일시",
		type: String,
	})
	@CreateDateColumn({ type: "timestamptz" })
	createdAt: Date;
}

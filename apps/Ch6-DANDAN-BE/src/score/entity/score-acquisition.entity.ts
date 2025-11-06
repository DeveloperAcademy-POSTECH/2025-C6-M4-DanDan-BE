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
import { WalkCompletion } from "@/walk/entity/walk-completion.entity";

@Entity("score_acquisition")
@Index(["userId"])
@Index(["periodId"])
@Index(["walkCompletionId"], { unique: true })
@Index(["periodId", "zoneId"])
@Index(["acquiredAt"])
export class ScoreAcquisition {
	@ApiProperty({
		description: "점수 획득 ID (UUID)",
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
		description: "산책 완료 기록 ID (FK to walk_completion)",
		example: "123e4567-e89b-12d3-a456-426614174003",
	})
	@Column({ type: "uuid", comment: "FK to walk_completion" })
	walkCompletionId: string;

	@ManyToOne(() => WalkCompletion, { onDelete: "CASCADE" })
	@JoinColumn({ name: "walkCompletionId" })
	walkCompletion!: WalkCompletion;

	@ApiProperty({
		description: "획득 점수",
		example: 1,
		default: 1,
	})
	@Column({ type: "int", default: 1, comment: "획득 점수" })
	points: number;

	@ApiProperty({
		description: "획득 일시",
		example: "2025-11-02T14:35:00Z",
	})
	@Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
	acquiredAt: Date;
}

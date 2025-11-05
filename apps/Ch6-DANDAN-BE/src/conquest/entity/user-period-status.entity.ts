import { Base } from "@common/entity/base.entity";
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
import { ConquestPeriod } from "./conquest-period.entity";
import { Team } from "./team.entity";

@Entity("user_period_status")
@Index(["userId"])
@Index(["periodId"])
@Index(["userId", "periodId"], { unique: true })
@Index(["periodId", "teamId", "totalScore"])
@Index(["periodId", "totalScore"])
export class UserPeriodStatus extends Base {
	@ApiProperty({
		description: "사용자 기간 상태 ID (UUID)",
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
		description: "팀 ID (FK to team)",
		example: "123e4567-e89b-12d3-a456-426614174003",
	})
	@Column({ type: "uuid", comment: "FK to team" })
	teamId: string;

	@ManyToOne(() => Team)
	@JoinColumn({ name: "teamId" })
	team!: Team;

	@ApiProperty({
		description: "주간 총점",
		example: 42,
		default: 0,
	})
	@Column({ type: "int", default: 0, comment: "주간 총점" })
	totalScore: number;

	@ApiProperty({
		description: "최초 점수 획득 시간 (같은 점수일 때 순위 결정 기준)",
		example: "2025-01-15T10:30:00.000Z",
		required: false,
	})
	@Column({
		type: "timestamptz",
		nullable: true,
		comment: "최초 점수 획득 시간",
	})
	firstAcquiredAt?: Date | null;

	@ApiProperty({
		description: "팀 내 순위 (집계 후 업데이트)",
		example: 5,
		required: false,
	})
	@Column({
		type: "int",
		nullable: true,
		comment: "팀 내 순위 (집계 후 업데이트)",
	})
	rankInTeam?: number | null;

	@ApiProperty({
		description: "전체 순위 (집계 후 업데이트)",
		example: 23,
		required: false,
	})
	@Column({
		type: "int",
		nullable: true,
		comment: "전체 순위 (집계 후 업데이트)",
	})
	rankOverall?: number | null;
}

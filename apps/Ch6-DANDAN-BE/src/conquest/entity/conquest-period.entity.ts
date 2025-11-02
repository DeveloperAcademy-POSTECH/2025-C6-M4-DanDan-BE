import { Base } from "@common/entity/base.entity";
import { ApiProperty } from "@nestjs/swagger";
import {
	Column,
	Entity,
	Index,
	JoinColumn,
	ManyToOne,
	PrimaryGeneratedColumn,
} from "typeorm";
import { Team } from "./team.entity";

export enum ConquestPeriodStatus {
	ACTIVE = "active",
	COMPLETED = "completed",
}

@Entity("conquest_period")
@Index(["startDate", "endDate"])
@Index(["status"])
@Index(["weekIndex"])
export class ConquestPeriod extends Base {
	@ApiProperty({
		description: "정복전 기간 ID (UUID)",
		example: "123e4567-e89b-12d3-a456-426614174000",
	})
	@PrimaryGeneratedColumn("uuid")
	id!: string;

	@ApiProperty({
		description: "주차 번호 (1, 2, 3...)",
		example: 1,
	})
	@Column({ type: "int", comment: "주차 번호 (1, 2, 3...)" })
	weekIndex: number;

	@ApiProperty({
		description: "시작 일시",
		example: "2025-11-04T05:00:00Z",
	})
	@Column({ type: "timestamptz" })
	startDate: Date;

	@ApiProperty({
		description: "종료 일시 (start_date + 7일)",
		example: "2025-11-11T05:00:00Z",
	})
	@Column({ type: "timestamptz", comment: "start_date + 7일" })
	endDate: Date;

	@ApiProperty({
		description: "상태 (active, completed)",
		example: "active",
		enum: ["active", "completed"],
	})
	@Column({
		type: "enum",
		enum: ConquestPeriodStatus,
		default: ConquestPeriodStatus.ACTIVE,
		comment: "active, completed",
	})
	status: ConquestPeriodStatus;

	@ApiProperty({
		description: "우승 팀 ID",
		example: "123e4567-e89b-12d3-a456-426614174001",
		required: false,
	})
	@Column({ type: "uuid", nullable: true, comment: "FK to team" })
	winningTeamId?: string | null;

	@ManyToOne(() => Team, { nullable: true })
	@JoinColumn({ name: "winningTeamId" })
	winningTeam?: Team | null;
}

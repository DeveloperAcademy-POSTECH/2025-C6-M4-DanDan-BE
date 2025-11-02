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
} from "typeorm";
import { ConquestPeriod } from "./conquest-period.entity";
import { Team } from "./team.entity";

@Entity("rank_snapshot")
@Index(["periodId"])
@Index(["userId"])
@Index(["periodId", "userId"], { unique: true })
@Index(["periodId", "rankOverall"])
@Index(["periodId", "teamId", "rankInTeam"])
export class RankSnapshot {
	@ApiProperty({
		description: "랭킹 스냅샷 ID (UUID)",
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

	@ManyToOne(() => User)
	@JoinColumn({ name: "userId" })
	user!: User;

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
		description: "최종 점수",
		example: 58,
	})
	@Column({ type: "int", comment: "최종 점수" })
	finalScore: number;

	@ApiProperty({
		description: "팀 내 최종 순위",
		example: 3,
	})
	@Column({ type: "int", comment: "팀 내 최종 순위" })
	rankInTeam: number;

	@ApiProperty({
		description: "전체 최종 순위",
		example: 12,
	})
	@Column({ type: "int", comment: "전체 최종 순위" })
	rankOverall: number;

	@ApiProperty({
		description: "소속 팀이 점령한 구역 수",
		example: 9,
		default: 0,
	})
	@Column({ type: "int", default: 0, comment: "소속 팀이 점령한 구역 수" })
	zonesConquered: number;

	@ApiProperty({
		description: "상위 15명 기여자 여부",
		example: true,
		default: false,
	})
	@Column({ type: "boolean", default: false, comment: "상위 15명 기여자 여부" })
	isTopContributor: boolean;

	@ApiProperty({
		description: "생성 일시",
		type: String,
	})
	@CreateDateColumn({ type: "timestamptz" })
	createdAt: Date;
}

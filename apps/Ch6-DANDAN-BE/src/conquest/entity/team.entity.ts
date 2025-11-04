import { ApiProperty } from "@nestjs/swagger";
import {
	Column,
	CreateDateColumn,
	Entity,
	Index,
	PrimaryGeneratedColumn,
} from "typeorm";

@Entity("team")
export class Team {
	@ApiProperty({
		description: "팀 ID (UUID)",
		example: "123e4567-e89b-12d3-a456-426614174000",
	})
	@PrimaryGeneratedColumn("uuid")
	id!: string;

	@ApiProperty({
		description: "팀 이름 (white, blue 등)",
		example: "white",
	})
	@Index({ unique: true })
	@Column({
		type: "varchar",
		length: 50,
		unique: true,
		comment: "white, blue 등",
	})
	teamName: string;

	@ApiProperty({
		description: "팀 색상 (HEX 코드)",
		example: "#FFFFFF",
	})
	@Column({ type: "varchar", length: 20, comment: "HEX 색상 코드" })
	teamColor: string;

	// @ApiProperty({
	// 	description: "팀 설명",
	// 	example: "백팀",
	// 	required: false,
	// })
	// @Column({ type: "varchar", length: 255, nullable: true })
	// description?: string | null;

	@ApiProperty({
		description: "생성 일시",
		type: String,
	})
	@CreateDateColumn({ type: "timestamptz" })
	createdAt: Date;
}

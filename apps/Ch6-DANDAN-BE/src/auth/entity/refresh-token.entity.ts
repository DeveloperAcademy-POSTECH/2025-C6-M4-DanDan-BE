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

@Entity("refresh_token")
@Index(["user", "revoked"]) // 조회 성능 향상
export class RefreshToken {
	@ApiProperty({ description: "리프레시 토큰 ID (UUID)" })
	@PrimaryGeneratedColumn("uuid")
	id!: string;

	@ApiProperty({
		description: "사용자 ID",
		example: "123e4567-e89b-12d3-a456-426614174000",
	})
	@Column({ type: "uuid" })
	userId: string;

	@ManyToOne(
		() => User,
		(user) => user.refreshTokens,
		{ onDelete: "CASCADE" },
	)
	@JoinColumn({ name: "userId" })
	user!: User;

	@ApiProperty({
		description: "토큰 식별자(JWT jti)",
		example: "8b2b7a5b-5b7c-4f6e-a1ff-2f5a9d6e2c3d",
	})
	@Index({ unique: true })
	@Column({ type: "varchar", length: 64, unique: true })
	jti!: string;

	@ApiProperty({
		description: "리프레시 토큰 원문에 대한 해시(bcrypt)",
		example: "$2b$10$...",
	})
	@Column({ type: "varchar", length: 256 })
	hash!: string;

	@ApiProperty({ description: "만료 일시", type: String })
	@Column({ type: "timestamptz" })
	expiresAt!: Date;

	@ApiProperty({ description: "폐기 여부", default: false })
	@Column({ type: "boolean", default: false })
	revoked!: boolean;
}

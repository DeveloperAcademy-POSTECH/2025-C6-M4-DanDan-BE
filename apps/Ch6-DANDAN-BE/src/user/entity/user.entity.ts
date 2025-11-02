import { Base } from "@common/entity/base.entity";
import { ApiProperty } from "@nestjs/swagger";
import { Exclude } from "class-transformer";
import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { RefreshToken } from "@/auth/entity/refresh-token.entity";

@Entity("user")
export class User extends Base {
	@ApiProperty({
		description: "사용자 ID (UUID)",
		example: "123e4567-e89b-12d3-a456-426614174000",
	})
	@PrimaryGeneratedColumn("uuid")
	id!: string;

	@ApiProperty({
		description: "게스트 여부",
		example: true,
	})
	@Column({ default: true, type: "boolean" })
	isGuest: boolean;

	@ApiProperty({
		description: "사용자 이름",
		example: "산책러",
	})
	@Column({ type: "varchar", length: 50 })
	name: string;

	@ApiProperty({
		description: "프로필 이미지 URL",
		example: "https://example.com/profile.jpg",
		required: false,
	})
	@Column({ nullable: true, type: "varchar", length: 256 })
	profileUrl?: string | null;

	@ApiProperty({
		description: "프로필 이미지 키 (스토리지)",
		example: "profiles/user-123.jpg",
		required: false,
	})
	@Column({ nullable: true, type: "varchar", length: 256 })
	profileImageKey?: string | null;

	// RefreshToken과의 관계 (One User to Many RefreshTokens)
	// API 응답에는 포함하지 않음
	@Exclude()
	@OneToMany(
		() => RefreshToken,
		(refreshToken) => refreshToken.user,
	)
	refreshTokens?: RefreshToken[];
}

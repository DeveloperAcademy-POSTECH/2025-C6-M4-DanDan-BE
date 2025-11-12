import { Base } from "@common/entity/base.entity";
import { ApiProperty } from "@nestjs/swagger";
import { Exclude } from "class-transformer";
import {
	Column,
	Entity,
	Index,
	OneToMany,
	PrimaryGeneratedColumn,
} from "typeorm";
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
	@Index()
	@Column({ type: "varchar", length: 100 })
	name: string;

	@ApiProperty({
		description: "프로필 이미지 URL",
		example: "https://example.com/profile.jpg",
		required: false,
	})
	@Column({ nullable: true, type: "varchar", length: 255 })
	profileUrl?: string | null;

	@ApiProperty({
		description: "프로필 이미지 키 (스토리지)",
		example: "profiles/user-123.jpg",
		required: false,
	})
	@Column({ nullable: true, type: "varchar", length: 255 })
	profileImageKey?: string | null;

	@ApiProperty({
		description: "총 승리 횟수",
		example: 3,
		default: 0,
	})
	@Column({ type: "int", default: 0, comment: "총 승리 횟수" })
	totalVictoryCount: number;

	@ApiProperty({
		description: "누적 총점",
		example: 245,
		default: 0,
	})
	@Column({ type: "int", default: 0, comment: "누적 총점" })
	totalScore: number;

	// RefreshToken과의 관계 (One User to Many RefreshTokens)
	// API 응답에는 포함하지 않음
	@Exclude()
	@OneToMany(
		() => RefreshToken,
		(refreshToken) => refreshToken.user,
	)
	refreshTokens?: RefreshToken[];

	// Note: 이번 UT를 위한 컬럼
	@ApiProperty({
		description: "소속",
		example: "아무개중학교",
		type: "string",
	})
	@Column({ type: "varchar", length: 255, nullable: true })
	belonging?: string;
}

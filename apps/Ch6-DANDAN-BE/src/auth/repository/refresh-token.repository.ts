import { RefreshToken } from "@auth/entity/refresh-token.entity";
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { User } from "@user/entity/user.entity";
import { Repository } from "typeorm";

/**
 * RefreshToken Repository
 * - RefreshToken 엔티티에 대한 데이터 접근 로직 캡슐화
 * - TypeORM 의존성을 이 레이어에만 국한
 */
@Injectable()
export class RefreshTokenRepository {
	constructor(
		@InjectRepository(RefreshToken)
		private readonly repo: Repository<RefreshToken>,
	) {}

	/**
	 * RefreshToken 생성
	 */
	async create(data: {
		jti: string;
		hash: string;
		user: User;
		expiresAt: Date;
		access?: string;
		refresh?: string;
	}): Promise<RefreshToken> {
		const token = this.repo.create({
			jti: data.jti,
			hash: data.hash,
			user: data.user,
			expiresAt: data.expiresAt,
			revoked: false,
			access: data?.access ?? "",
			refresh: data?.refresh ?? "",
		});
		return this.repo.save(token);
	}

	/**
	 * JTI로 RefreshToken 조회 (User 관계 포함)
	 */
	async findByJti(jti: string): Promise<RefreshToken | null> {
		return this.repo.findOne({
			where: { jti },
			relations: ["user"],
		});
	}

	/**
	 * RefreshToken 폐기
	 */
	async revoke(token: RefreshToken): Promise<void> {
		token.revoked = true;
		await this.repo.save(token);
	}

	/**
	 * 특정 사용자의 모든 활성 RefreshToken 폐기
	 * (다중 디바이스 지원 시 사용)
	 */
	async revokeAllByUserId(userId: string): Promise<void> {
		await this.repo.update(
			{ user: { id: userId }, revoked: false },
			{ revoked: true },
		);
	}

	/**
	 * 만료된 RefreshToken 정리
	 * (Cron Job에서 주기적으로 실행)
	 */
	async deleteExpired(): Promise<void> {
		await this.repo
			.createQueryBuilder()
			.delete()
			.from(RefreshToken)
			.where("expiresAt < :now", { now: new Date() })
			.execute();
	}
}

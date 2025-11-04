import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { User } from "@user/entity/user.entity";
import { Repository } from "typeorm";

/**
 * User Repository
 * - User 엔티티에 대한 데이터 접근 로직 캡슐화
 * - TypeORM 의존성을 이 레이어에만 국한
 */
@Injectable()
export class UserRepository {
	constructor(
		@InjectRepository(User)
		private readonly repo: Repository<User>,
	) {}

	/**
	 * User 생성
	 */
	async create(data: {
		name: string;
		profileData?: {
			profileUrl: string;
			profileImageKey: string;
		};
		isGuest: boolean;
	}): Promise<User> {
		const user = this.repo.create({
			name: data.name,
			profileUrl: data.profileData?.profileUrl,
			profileImageKey: data.profileData?.profileImageKey,
			isGuest: data.isGuest,
		});
		return this.repo.save(user);
	}

	/**
	 * ID로 User 조회
	 */
	async findById(id: string): Promise<User | null> {
		return this.repo.findOne({ where: { id } });
	}

	/**
	 * ID로 User 조회 (없으면 예외 발생)
	 */
	async findByIdOrFail(id: string): Promise<User> {
		const user = await this.findById(id);
		if (!user) {
			throw new NotFoundException(`사용자를 찾을 수 없습니다. (ID: ${id})`);
		}
		return user;
	}

	/**
	 * User 업데이트
	 */
	async update(user: User): Promise<User> {
		return this.repo.save(user);
	}

	/**
	 * User Soft Delete
	 */
	async softDelete(user: User): Promise<void> {
		await this.repo.softRemove(user);
	}

	/**
	 * 이름으로 User 검색 (부분 일치)
	 */
	async findByNameLike(name: string, limit = 10): Promise<User[]> {
		return this.repo
			.createQueryBuilder("user")
			.where("user.name ILIKE :name", { name: `%${name}%` })
			.limit(limit)
			.getMany();
	}

	/**
	 * 모든 User 조회
	 */
	async findAll(): Promise<User[]> {
		return this.repo.find({
			order: { createdAt: "ASC" },
		});
	}

	/**
	 * User의 totalVictoryCount 증가
	 */
	async incrementVictoryCount(userIds: string[]): Promise<void> {
		if (userIds.length === 0) return;

		await this.repo
			.createQueryBuilder()
			.update(User)
			.set({
				totalVictoryCount: () => "totalVictoryCount + 1",
			})
			.whereInIds(userIds)
			.execute();
	}
}

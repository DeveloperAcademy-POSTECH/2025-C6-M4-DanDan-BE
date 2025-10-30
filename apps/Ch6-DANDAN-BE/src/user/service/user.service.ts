import { Injectable } from "@nestjs/common";
import { UserRepository } from "@user/repository";

@Injectable()
export class UserService {
	constructor(private readonly userRepository: UserRepository) {}

	async findById(id: string) {
		return await this.userRepository.findByIdOrFail(id);
	}

	async updateProfile(
		userId: string,
		updateData: {
			name: string;
			profileData?: {
				profileUrl: string;
				profileImageKey: string;
			};
		},
	) {
		const existingUser = await this.userRepository.findByIdOrFail(userId);
		const updateUser = {
			...existingUser,
			...{
				name: updateData.name,
				profileImageKey: updateData.profileData?.profileImageKey,
				profileUrl: updateData.profileData?.profileUrl,
			},
		};
		return await this.userRepository.update(updateUser);
	}
}

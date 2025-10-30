import { Injectable } from "@nestjs/common";
import { UserRepository } from "@user/repository";

@Injectable()
export class UserService {
	constructor(private readonly userRepository: UserRepository) {}

	async findById(id: string) {
		return await this.userRepository.findByIdOrFail(id);
	}
}

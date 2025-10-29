import { Exclude } from "class-transformer";
import { CreateDateColumn, DeleteDateColumn, UpdateDateColumn } from "typeorm"; // entity 확인

// entity 확인
export class Base {
	@CreateDateColumn({ type: "timestamptz" })
	@Exclude()
	createdAt: Date;

	@UpdateDateColumn({ type: "timestamptz" })
	@Exclude()
	updatedAt: Date;

	@DeleteDateColumn({ type: "timestamptz", nullable: true })
	@Exclude()
	deleteAt?: Date;
}

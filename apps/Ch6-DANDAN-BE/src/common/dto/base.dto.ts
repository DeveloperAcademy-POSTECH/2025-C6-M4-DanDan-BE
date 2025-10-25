import { PartialOptional } from "@common/type/partial-optional.type";

export class BaseDto {
	/**
	 * 생성자
	 * @param partial - 부분적으로 초기화할 객체
	 */
	constructor(partial: PartialOptional<BaseDto>) {
		Object.assign(this, partial);
	}
}

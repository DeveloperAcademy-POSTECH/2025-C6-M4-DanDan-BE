import { OptionalKeys } from "./optional-keys.type";
import { RequiredKeys } from "./required-keys.type";

// 필수는 필수로, 옵셔널은 옵셔널로 유지하는 타입
export type PartialOptional<T> = Required<Pick<T, RequiredKeys<T>>> &
	Partial<Pick<T, OptionalKeys<T>>>;

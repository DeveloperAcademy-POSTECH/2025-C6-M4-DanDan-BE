import { OptionalKeys } from "./optional-keys.type";

// 필수 프로퍼티만 추출
export type RequiredKeys<T> = Exclude<keyof T, OptionalKeys<T>>;

// 옵셔널 프로퍼티만 추출
export type OptionalKeys<T> = {
	[K in keyof T]: T[K] extends undefined ? K : never;
}[keyof T];

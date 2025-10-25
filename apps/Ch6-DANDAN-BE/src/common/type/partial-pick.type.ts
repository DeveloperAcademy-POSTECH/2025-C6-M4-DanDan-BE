/**
 * 특정 엔티티에서 원하는 필드만 선택하고 모두 옵셔널로 만드는 유틸리티 타입
 * @template T - 원본 엔티티 타입
 * @template K - 선택할 필드 키들
 *
 * @example
 * // Group 엔티티에서 특정 필드만 선택하여 옵셔널로 만들기
 * type UpdateGroupDto = PartialPick<Group, "name" | "description" | "thumbnailUrl">;
 *
 * @example
 * // User 엔티티에서 프로필 관련 필드만 선택
 * type UpdateProfileDto = PartialPick<User, "name" | "bio" | "avatarUrl">;
 */
export type PartialPick<T, K extends keyof T> = Partial<Pick<T, K>>;

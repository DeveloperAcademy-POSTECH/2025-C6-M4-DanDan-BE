import { SetMetadata } from "@nestjs/common";

export const OWNER_PARAM_KEY = Symbol("ownerParamKey");

/**
 * 라우트 파라미터 중 리소스 소유자 식별자 키를 지정합니다.
 * 예) @OwnerParam('userId') -> req.params.userId와 request.user.sub 비교용
 */
export const OwnerParam = (paramKey: string = "userId") =>
	SetMetadata(OWNER_PARAM_KEY, paramKey);

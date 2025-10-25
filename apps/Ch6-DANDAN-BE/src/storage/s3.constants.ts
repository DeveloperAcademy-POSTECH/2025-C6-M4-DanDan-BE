import { S3Client } from "@aws-sdk/client-s3";

// S3 클라이언트 토큰 심볼. 애플리케이션 전역에서 동일 토큰을 사용해 주입합니다.
export const S3_CLIENT = Symbol("S3_CLIENT");

// 타입 보조: 주입받는 곳에서 타입 지정 시 사용(선택).
export type S3ClientType = S3Client;

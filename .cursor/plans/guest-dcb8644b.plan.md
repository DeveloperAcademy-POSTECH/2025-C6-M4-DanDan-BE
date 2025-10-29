<!-- dcb8644b-623b-411d-9f9b-7e26231e4a7e 6f93b2ac-e81c-4c7a-819c-d45be8bb4898 -->
# 게스트 익명 로그인 구현 계획

## 1. 게스트 도메인 모델링

- `apps/Ch6-DANDAN-BE/src/app/auth/guest/guest-user.entity.ts`에 게스트 전용 엔터티 생성 (필드: `id`, `installId`, `deviceSecretHash`, `displayName`, `profileImageUrl`, `lastLoginAt` 등)
- `GuestUserRepository` 인터페이스와 TypeORM 구현체 분리해 SRP 유지
- `deviceSecret`과 `refreshToken`은 BCrypt 등으로 해시 저장, 감사 필드(`createdAt`, `updatedAt`, `lastIp`) 추가

## 2. 게스트 인증 서비스 계층

- `GuestAuthService`에서 등록/로그인/토큰 재발급 흐름 구현
- 등록: Keychain 보관 `installId` + 닉네임/프로필 수신 → `deviceSecret` 서버 생성 후 반환
- 로그인: `installId` + `deviceSecret` 검증, 토큰 발급, 실패 시 누적 카운트/락 정책 반영
- 재발급: `refreshToken` 검증 후 새 액세스토큰/리프레시토큰 발급, 회전 처리
- `JwtModule` 서브 모듈 분리 (`GuestJwtModule`) 후 `access`는 짧게, `refresh`는 길게 설정

## 3. HTTP 인터페이스 및 가드 적용

- `GuestAuthController`에 `POST /auth/guest/register`, `POST /auth/guest/login`, `POST /auth/guest/refresh` 작성 및 Swagger 문서화
- 게스트 전용 `AuthGuard` 작성하여 `guest` 전략(JWT) 연결, `RequestUser` 타입 확장
- 기존 `AppModule`에 `GuestAuthModule` 등록하고 전역 예외/응답 DTO 정리

## 4. 클라이언트 핸드셰이크 및 보안 장치

- iOS: 첫 실행 시 `UUID().uuidString`을 Keychain에 저장하고, 회원 가입 시 이 `installId` 전송
- 서버 응답: `deviceSecret`과 초기 `refreshToken`을 함께 내려 Keychain 저장 지시, 재설치 복구 가이드 마련
- 재설치/디바이스 변경 대비: `installId` 변경 감지 → 프로필 마이그레이션 API 제공, 분실 신고/재발급 플로우 문서화
- 레이트리밋(`@nestjs/throttler` 또는 NGINX)과 IP/UA 로깅, 의심 시 재인증 요구

## 5. 테스트 및 운영 점검

- 서비스/컨트롤러 유닛 테스트로 정상/오류 시나리오 검증 (토큰 회전, 잘못된 비밀키, 비활성 계정)
- E2E 테스트에서 iOS 흐름 모사, Swagger 문서 스냅샷 업데이트
- 운영 모니터링: 로그인 실패율, 비정상 토큰 사용 지표 수집 및 알림 연동

### To-dos

- [ ] 게스트 유저 엔터티와 저장소 계층 정의
- [ ] 등록/로그인/재발급 서비스 로직과 JWT 모듈 구성
- [ ] 컨트롤러·가드·Swagger 문서화 및 AppModule 연결
- [ ] 클라이언트 핸드셰이크, 회복 플로우, 레이트리밋, 테스트/모니터링 정비
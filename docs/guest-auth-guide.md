# 게스트 인증 시스템 가이드

## 개요

JWT 기반의 안전한 게스트 인증 시스템으로, **Refresh Token Rotation**을 통해 보안을 강화했습니다.

## 주요 특징

### 보안 기능

- **JWT 기반 인증**: Access Token (1시간) + Refresh Token (7일)
- **Refresh Token Rotation**: 토큰 갱신 시 기존 토큰 폐기 및 새 토큰 발급
- **Refresh Token 해시화**: bcrypt + pepper로 해시화하여 PostgreSQL에 저장
- **JTI(JWT ID) 기반 추적**: 각 Refresh Token을 고유 ID로 관리

### 사용자 경험

- **간편한 회원가입**: 이름과 프로필 사진만으로 즉시 시작
- **자동 로그인**: Refresh Token으로 앱 재진입 시 자동 인증
- **완전한 익명성**: 이메일이나 전화번호 불필요

## 토큰 구조

### Access Token

```json
{
  "sub": "user-uuid",
  "name": "산책러",
  "typ": "access",
  "iat": 1234567890,
  "exp": 1234571490,
  "iss": "pohang-forest-walk",
  "aud": "pohang-forest-walk-user"
}
```

### Refresh Token

```json
{
  "sub": "user-uuid",
  "name": "산책러",
  "jti": "refresh-token-uuid",
  "typ": "refresh",
  "iat": 1234567890,
  "exp": 1235172690,
  "iss": "pohang-forest-walk",
  "aud": "pohang-forest-walk-user"
}
```

## API 엔드포인트

### 1. 게스트 회원가입

```http
POST /api/v1/auth/guest/register
Content-Type: application/json

{
  "name": "산책러",
  "profileUrl": "https://example.com/profile.jpg",  // 선택
  "platform": "iOS 17.2"                            // 선택
}
```

**응답:**

```json
{
  "user": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "name": "산책러",
    "isGuest": true,
    "profileUrl": "https://example.com/profile.jpg",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### 2. Access Token 갱신 (Refresh Token Rotation)

```http
POST /api/v1/auth/guest/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**응답:**

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**⚠️ 중요**: 갱신 시 기존 Refresh Token은 자동으로 폐기되며, 새 Refresh Token이 발급됩니다. 클라이언트는 반드시 새 토큰으로 업데이트해야 합니다.

## Refresh Token Rotation 보안

### 동작 방식

1. **갱신 요청**: 클라이언트가 Refresh Token으로 `/auth/guest/refresh` 호출
2. **검증**:
   - JWT 서명 검증
   - JTI로 DB에서 토큰 레코드 조회
   - 폐기 여부 확인 (revoked = false)
   - 만료 시간 확인
   - bcrypt + pepper로 해시 일치 확인
3. **회전**:
   - 기존 토큰 폐기 (revoked = true)
   - 새 Access Token + Refresh Token 발급
   - 새 Refresh Token을 해시화하여 DB에 저장
4. **응답**: 새 토큰 쌍 반환

### 보안 이점

- **토큰 탈취 방어**: 토큰 사용 시마다 회전하므로 탈취된 토큰의 수명이 짧음
- **재사용 공격 방어**: 기존 토큰은 즉시 폐기되므로 재사용 불가
- **추적 가능**: JTI로 각 토큰의 생명주기 추적

## iOS 클라이언트 구현 가이드

### 1. 토큰 관리

```swift
import Foundation
import Security

class AuthManager {
    static let shared = AuthManager()

    private let keychainKey = "com.dandan.refreshToken"
    private let accessTokenKey = "com.dandan.accessToken"

    // Access Token은 UserDefaults (짧은 수명)
    var accessToken: String? {
        get { UserDefaults.standard.string(forKey: accessTokenKey) }
        set { UserDefaults.standard.set(newValue, forKey: accessTokenKey) }
    }

    // Refresh Token은 Keychain (안전한 저장소)
    var refreshToken: String? {
        get { KeychainHelper.load(key: keychainKey) }
        set {
            if let value = newValue {
                KeychainHelper.save(key: keychainKey, data: value)
            } else {
                KeychainHelper.delete(key: keychainKey)
            }
        }
    }
}
```

### 2. 회원가입

```swift
func registerGuest(name: String, profileUrl: String?) async throws -> AuthResponse {
    let url = URL(string: "https://api.dandan.com/api/v1/auth/guest/register")!
    var request = URLRequest(url: url)
    request.httpMethod = "POST"
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")

    let body: [String: Any?] = [
        "name": name,
        "profileUrl": profileUrl,
        "platform": "iOS \(UIDevice.current.systemVersion)"
    ]

    request.httpBody = try JSONSerialization.data(withJSONObject: body)

    let (data, _) = try await URLSession.shared.data(for: request)
    let response = try JSONDecoder().decode(RegisterResponse.self, from: data)

    // 토큰 저장 (중요!)
    AuthManager.shared.accessToken = response.accessToken
    AuthManager.shared.refreshToken = response.refreshToken

    return response
}
```

### 3. 자동 로그인 (앱 시작 시)

```swift
func autoLogin() async throws -> Bool {
    guard let refreshToken = AuthManager.shared.refreshToken else {
        return false // 로그인 필요
    }

    do {
        let tokens = try await refreshTokens(refreshToken)

        // ⚠️ 중요: Rotation이므로 새 토큰으로 업데이트
        AuthManager.shared.accessToken = tokens.accessToken
        AuthManager.shared.refreshToken = tokens.refreshToken

        return true // 자동 로그인 성공
    } catch {
        // Refresh Token이 만료되었거나 무효함
        AuthManager.shared.refreshToken = nil
        AuthManager.shared.accessToken = nil
        return false // 로그인 필요
    }
}
```

### 4. 토큰 갱신 (Rotation)

```swift
func refreshTokens(_ refreshToken: String) async throws -> TokenPair {
    let url = URL(string: "https://api.dandan.com/api/v1/auth/guest/refresh")!
    var request = URLRequest(url: url)
    request.httpMethod = "POST"
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")

    let body = ["refreshToken": refreshToken]
    request.httpBody = try JSONSerialization.data(withJSONObject: body)

    let (data, response) = try await URLSession.shared.data(for: request)

    guard let httpResponse = response as? HTTPURLResponse,
          httpResponse.statusCode == 201 else {
        throw AuthError.invalidRefreshToken
    }

    let result = try JSONDecoder().decode(TokenPair.self, from: data)
    return result
}

struct TokenPair: Codable {
    let accessToken: String
    let refreshToken: String
}
```

### 5. API 요청 with 자동 토큰 갱신

```swift
func makeAuthenticatedRequest<T: Decodable>(
    url: URL,
    method: String = "GET",
    body: Data? = nil
) async throws -> T {
    guard var accessToken = AuthManager.shared.accessToken else {
        throw AuthError.notAuthenticated
    }

    var request = URLRequest(url: url)
    request.httpMethod = method
    request.setValue("Bearer \(accessToken)", forHTTPHeaderField: "Authorization")
    request.httpBody = body

    let (data, response) = try await URLSession.shared.data(for: request)

    // 401 에러 시 토큰 갱신 후 재시도
    if let httpResponse = response as? HTTPURLResponse,
       httpResponse.statusCode == 401 {

        guard let refreshToken = AuthManager.shared.refreshToken else {
            throw AuthError.notAuthenticated
        }

        // 토큰 갱신 (Rotation)
        let tokens = try await refreshTokens(refreshToken)

        // ⚠️ 중요: 새 토큰으로 업데이트
        AuthManager.shared.accessToken = tokens.accessToken
        AuthManager.shared.refreshToken = tokens.refreshToken

        // 재시도
        request.setValue("Bearer \(tokens.accessToken)", forHTTPHeaderField: "Authorization")
        let (retryData, _) = try await URLSession.shared.data(for: request)
        return try JSONDecoder().decode(T.self, from: retryData)
    }

    return try JSONDecoder().decode(T.self, from: data)
}
```

### 6. Keychain Helper

```swift
struct KeychainHelper {
    static func save(key: String, data: String) {
        let data = data.data(using: .utf8)!
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key,
            kSecValueData as String: data
        ]

        SecItemDelete(query as CFDictionary)
        SecItemAdd(query as CFDictionary, nil)
    }

    static func load(key: String) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]

        var dataTypeRef: AnyObject?
        let status = SecItemCopyMatching(query as CFDictionary, &dataTypeRef)

        if status == errSecSuccess,
           let data = dataTypeRef as? Data,
           let value = String(data: data, encoding: .utf8) {
            return value
        }

        return nil
    }

    static func delete(key: String) {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key
        ]

        SecItemDelete(query as CFDictionary)
    }
}
```

## 데이터베이스 스키마

### users 테이블

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  is_guest BOOLEAN DEFAULT true,
  name VARCHAR(256) NOT NULL,
  profile_url VARCHAR(256),
  profile_image_key VARCHAR(256),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
```

### refresh_tokens 테이블

```sql
CREATE TABLE refresh_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  jti VARCHAR(64) UNIQUE NOT NULL,
  hash VARCHAR(256) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_refresh_tokens_jti ON refresh_tokens(jti);
CREATE INDEX idx_refresh_tokens_user_revoked ON refresh_tokens(user_id, revoked);
```

## 환경 변수

```env
# JWT Access Token (1시간)
JWT_SECRET=your-secret-key-min-32-characters-long
JWT_EXPIRES_IN=1h
JWT_ISS=pohang-forest-walk
JWT_AUD=pohang-forest-walk-user

# JWT Refresh Token (7일)
JWT_REFRESH_SECRET=your-refresh-secret-key-min-32-characters-long
JWT_REFRESH_EXPIRES_IN=7d
JWT_REFRESH_PEPPER=your-pepper-min-32-characters
```

## 보안 고려사항

### 1. Refresh Token 저장

- **클라이언트**: iOS Keychain에 안전하게 저장
- **서버**: bcrypt + pepper로 해시화하여 PostgreSQL에 저장
- **절대 금지**: UserDefaults, 일반 파일, 로컬 스토리지에 저장

### 2. Refresh Token Rotation

- 토큰 갱신 시마다 기존 토큰 폐기
- 클라이언트는 항상 새 토큰으로 업데이트 필수
- 재사용 공격 방어

### 3. 네트워크 보안

- 모든 API 요청은 HTTPS를 통해서만 전송
- Certificate Pinning 권장

### 4. 에러 처리

- 401 에러 시 자동 토큰 갱신 시도
- Refresh Token 만료 시 재로그인 유도
- 갱신 실패 시 모든 토큰 삭제

## 테스트

### 1. 회원가입 테스트

```bash
curl -X POST http://localhost:3000/api/v1/auth/guest/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "테스트유저",
    "platform": "iOS 17.2"
  }'
```

### 2. 토큰 갱신 테스트

```bash
curl -X POST http://localhost:3000/api/v1/auth/guest/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "YOUR_REFRESH_TOKEN"
  }'
```

### 3. 인증된 API 호출 테스트

```bash
curl -X GET http://localhost:3000/api/v1/some-protected-endpoint \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

## Swagger API 문서

개발 환경에서 Swagger UI를 통해 API를 테스트할 수 있습니다:

```
http://localhost:3000/api/v1/docs
```

1. `/auth/guest/register` 엔드포인트로 회원가입
2. 받은 `accessToken`을 우측 상단 "Authorize" 버튼에 입력
3. 인증이 필요한 엔드포인트들을 테스트

## 문제 해결

### 토큰이 유효하지 않다고 나옵니다

- JWT_SECRET과 JWT_REFRESH_SECRET이 제대로 설정되었는지 확인
- 토큰이 만료되지 않았는지 확인
- Authorization 헤더 형식이 `Bearer {token}`인지 확인

### Refresh Token으로 갱신이 안 됩니다

- Refresh Token이 만료되었거나 무효화되었을 수 있음
- 이전 갱신 시 받은 새 토큰으로 업데이트했는지 확인
- 갱신 후에는 반드시 새 Refresh Token 사용 필요

### 갱신 후 이전 토큰이 작동하지 않습니다

- **의도된 동작입니다** (Refresh Token Rotation)
- 갱신 시 이전 토큰은 자동으로 폐기됩니다
- 항상 최신 토큰을 사용해야 합니다

## 구현 완료 항목

✅ RefreshToken Entity (JTI 기반, bcrypt 해시)
✅ JwtAuthGuard (Access Token 검증)
✅ CurrentUser Decorator
✅ AuthService (회원가입, 토큰 갱신 with Rotation)
✅ AuthController (게스트 등록, 토큰 갱신)
✅ JWT 유틸리티 함수 (signAccessToken, signRefreshToken)
✅ DTOs (GuestRegisterDto, RefreshDto)
✅ Swagger 문서화

## 다음 단계

추후 필요시 구현할 수 있는 기능:

1. **소셜 로그인 연동**: 게스트 계정을 소셜 계정으로 업그레이드
2. **다중 디바이스 지원**: 디바이스별 Refresh Token 관리
3. **토큰 블랙리스트**: Redis를 활용한 즉시 토큰 무효화
4. **로그아웃 기능**: 현재 Refresh Token 수동 폐기
5. **사용자 프로필 관리**: UserModule 추가 (조회, 수정, 삭제)

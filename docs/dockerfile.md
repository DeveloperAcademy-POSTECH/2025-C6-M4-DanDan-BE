### Dockerfile 설명서

목적
- NX 기반 NestJS 앱을 멀티 스테이지로 빌드하여 작은 런타임 이미지를 생성하고, 컨테이너 내부 헬스체크를 제공

구성
- base 스테이지
  - Node 22-alpine, 빌드 도구 설치, pnpm 설치
  - 최소 메니페스트만 복사 후 `pnpm install --frozen-lockfile --ignore-scripts`
  - 전체 소스 복사 후 `pnpm nx build Ch6-DANDAN-BE --configuration=production`
- production 스테이지
  - 비루트 사용자 `nestjs`로 실행
  - 런타임 의존성만 설치(`--prod`)
  - `dist`만 복사, 포트 3000 노출, HEALTHCHECK 정의
  - CMD: `node dist/apps/Ch6-DANDAN-BE/main.js`

의도
- 캐시 효율: 의존성 설치를 최대한 캐시, 빌드 변경에만 영향
- 보안: 비루트 사용자 실행, 필요 최소 파일만 포함
- 가용성: 컨테이너 자체 HEALTHCHECK로 오케스트레이션/compose 상태 파악 용이


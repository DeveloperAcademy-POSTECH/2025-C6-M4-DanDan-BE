## CI/CD 배포 가이드 (Blue-Green, Self-hosted Runner)

### 1) 개요

- 목적: 초보자도 따라할 수 있는 CI/CD(무중단 Blue-Green) 전체 흐름과 파일/코드 설명, 트러블슈팅 정리
- 대상: 프로젝트 `Ch6-DANDAN-BE` 운영 배포
- 아키텍처 요약
  - CI: GitHub Actions에서 빌드 성공 시 repository_dispatch(ci-success) 이벤트 발행
  - CD: Self-hosted 러너에서 배포 실행 → 인프라(Postgres/Redis/SeaweedFS) 기동 → 신규 색상(blue/green) 앱 컨테이너 빌드/기동 → 내부 헬스 통과 → Nginx 업스트림 전환 → 퍼블릭 헬스 확인 → 구색상 종료

---

### 2) 사전 준비(실서버)

1. DNS/SSL

   - 도메인 A레코드가 운영 서버 공인 IP를 가리키는지 확인
   - SSL 인증서/키 준비(예: `/etc/ssl/www.singyupark.cloud/fullchain.pem`, `privkey.pem`)
   - apex와 www를 모두 쓰려면 두 도메인 모두 SAN에 포함 권장

2. 디렉터리/환경변수

   - 배포 루트: `/home/<DEPLOY_USER>/deploy/<PROJECT_NAME>_Deployment`
   - 예: `/home/brandnew/deploy/PFW_Deployment`
   - 초기 파일: `current_env`(초깃값 `green`), `docker/nginx/conf.d/app.conf`

3. Docker external 네트워크

   - `dandan-network` (존재하지 않으면 스크립트가 생성)

4. Self-hosted Runner
   - 러너 계정이 `docker` 그룹 권한을 가지는지 확인
   - 서비스로 등록/시작 후 `docker compose version` 동작 확인

---

### 3) 레포지토리 내 주요 파일과 역할

- `.github/workflows/cd.yml`

  - CI 성공 신호(repository_dispatch: ci-success)로 트리거되는 CD 워크플로우
  - 운영 `.env` 생성/검증 → 배포 디렉터리 rsync → `scripts/deploy.sh` 실행 → 로그 업로드 → 사후 검증

- `scripts/deploy.sh`

  - Blue-Green 오케스트레이션 스크립트(락, 인프라 기동/헬스, 신규색상 빌드/기동, 내부 헬스, Nginx 전환, 퍼블릭 헬스, 구색상 종료)

- `scripts/rollback.sh`

  - 장애 시 반대편 색상을 기동→헬스 확인→Nginx 전환→퍼블릭 헬스→상태 갱신(수동 트리거용)

- `docker/*.yml`

  - `infra-compose.yml`: Postgres/Redis(+ SeaweedFS, profiles: seaweed)
  - `nginx-compose.yml`: 8080/8443 포트 노출, conf/인증서 마운트, 헬스체크
  - `blue-compose.yml`/`green-compose.yml`: 앱 컨테이너 정의(컨테이너명 고정)

- `docker/nginx/nginx.conf`, `docker/nginx/conf.d/app.conf`

  - 전역 설정과 가상호스트/업스트림 설정(업스트림은 blue/green 전환 대상)

- `Dockerfile`
  - 멀티 스테이지 빌드. 빌드 산출물 `dist`만 런타임 이미지에 포함. 내부 헬스체크 포함

---

### 4) 단계별 절차(처음 시도 시 추천 순서)

1. 앱 준비

   - 내부/퍼블릭 헬스 엔드포인트 구현(`GET /api/v1/health/docker`, `GET /api/v1/health`)
   - 환경변수 스키마 정리 (Joi 검증)

2. 컨테이너화

   - `Dockerfile` 멀티 스테이지 작성 (Node 22-alpine, pnpm, NX 빌드)

3. Compose 정의

   - `docker/infra-compose.yml`, `docker/nginx-compose.yml`, `docker/blue-compose.yml`, `docker/green-compose.yml`
   - 공통 external 네트워크 `dandan-network`

4. CD 워크플로우 작성

   - `.github/workflows/cd.yml`에서 `.env` 생성/검증 → `rsync` 동기화 → `scripts/deploy.sh` 실행 → 로그 업로드

5. 실서버 초기화

   - `current_env`(green), 인증서 위치 확인, 도커 네트워크 준비

6. 배포 실행
   - CI 성공 후 CD 자동 실행 또는 수동 repository_dispatch 트리거

---

### 5) 실행 흐름(스크립트 관점)

1. `scripts/deploy.sh`

   - docker compose 가용성 감지(`docker compose` 우선)
   - external 네트워크 보장(`dandan-network`)
   - 인프라 up(+ SeaweedFS는 프로파일)
   - `current_env`로 활성 색상 확인 → 반대편을 신규 색상으로 선택
   - 신규 색상 앱 빌드/기동 → 내부 헬스(`/api/v1/health/docker`) 성공 대기
   - `docker/nginx/conf.d/app.conf`의 업스트림을 신규 색상으로 치환 → `nginx -t` → reload
   - 퍼블릭 헬스(`$PUBLIC_BASE_URL/$API_PREFIX/health`) 확인
   - 이전 색상 컨테이너만 명시 제거(`docker rm -f dandan-backend-<old>`)
   - `current_env`를 신규 색상으로 갱신

2. `.github/workflows/cd.yml`
   - 러너 환경 검증 → `.env` 생성(시크릿/vars) → `.env` 필수값 검증
   - 배포 디렉터리 준비(rsync) → `deploy.sh` 실행(로그 `logs/deployment_*.log` 저장)
   - 사후 검증: 컨테이너 상태/`nginx -t`/퍼블릭 헬스 재확인

---

### 6) 주요 코드 스니펫/의도

1. 이전 색상 종료 방식(중요)

```bash
# scripts/deploy.sh (일부)
# 10) 이전 색상 종료(프로젝트 충돌 방지를 위해 컨테이너 명시 제거)
if [ "$CURRENT" = "green" ]; then
  docker rm -f dandan-backend-green >/dev/null 2>&1 || true
else
  docker rm -f dandan-backend-blue >/dev/null 2>&1 || true
fi
```

- 왜? `docker compose down`은 compose 프로젝트 단위로 동작해, orphan 경고/프로젝트 충돌 시 의도치 않게 신규 컨테이너까지 제거될 수 있음 → 컨테이너명 명시 제거로 안전하게 구색상만 종료

2. Nginx 업스트림 전환

```bash
# scripts/deploy.sh (일부)
sed -i -E "s@server dandan-backend-(blue|green):3000;@server $NEW_CTN:3000;@" "$NGINX_CONF"
docker exec dandan-nginx nginx -t
docker exec dandan-nginx nginx -s reload
```

- 업스트림 서버 문자열만 치환 후 설정 검증 → reload. 전환 시 오류가 나면 즉시 실패하도록 검증

3. 내부/퍼블릭 헬스

```bash
# scripts/deploy.sh (일부)
retry "docker exec $NEW_CTN wget -q -O - http://127.0.0.1:3000/$API_PREFIX/health/docker >/dev/null 2>&1" 20 5
retry "curl -fsS \"$PUBLIC_HEALTH_URL\" >/dev/null" 20 5
```

- 컨테이너 내부 포트로 앱이 정상 기동했는지 먼저 확인 → 외부 프록시 경유 퍼블릭 헬스로 노출 확인

4. SeaweedFS 조건부 기동

```yaml
# docker/infra-compose.yml (일부)
seaweedfs:
  profiles:
    - seaweed
```

```bash
# scripts/deploy.sh (일부)
SEAWEED_PROFILE_ARGS=""
if grep -Eq '^SEAWEED_FS_ENABLE=(true|1)$' "$ENV_FILE"; then
  SEAWEED_PROFILE_ARGS="--profile seaweed"
fi
$DOCKER_CMD --env-file "$ENV_FILE" -f "$INFRA_COMPOSE" $SEAWEED_PROFILE_ARGS up -d
```

- `.env` 플래그로 SeaweedFS를 선택적으로 기동

---

### 7) 파일 간 연관성

- CI → CD: CI 빌드 성공 → repository_dispatch(ci-success) → `.github/workflows/cd.yml` 실행
- CD → deploy.sh: `.env` 생성/검증/rsync 후 `scripts/deploy.sh` 호출
- deploy.sh → compose/nginx: 인프라/앱 compose로 컨테이너 기동, `app.conf` 치환 후 `nginx -t | reload`
- 런타임: Nginx(8080/8443) → 활성 색상 앱 컨테이너 → Postgres/Redis/SeaweedFS(내부 네트워크)

---

### 8) 트러블슈팅(이번에 겪은 이슈 정리)

1. 배포 후 post-verification에서 활성 컨테이너 미검출

   - 증상: `dandan-backend-blue`가 존재하지 않는 것으로 인식되어 검증 실패
   - 원인: `docker compose down`이 compose 프로젝트 충돌(orphan 컨테이너 경고) 상황에서 신규 컨테이너까지 제거
   - 해결: 구색상 종료를 컨테이너 단건 제거(`docker rm -f dandan-backend-<old>`)로 변경

2. 브라우저 “연결이 비공개로…” SSL 경고

   - 증상: apex 도메인으로 접근 시 인증서 불일치 경고
   - 원인: 인증서가 `www.singyupark.cloud`만 포함했을 때 `singyupark.cloud`로 접근
   - 해결: `www` 도메인으로 접근하거나 SAN에 두 도메인을 모두 포함한 인증서로 교체

3. API_PREFIX 표기 혼동
   - 증상: 일부 로그에서 경로 표기가 헷갈림
   - 원인: `/api/v1` vs `api/v1` 혼용
   - 해결: 운영 설정은 `api/v1`로 통일(헬스 경로는 스크립트에서 앞에 `/`를 붙여 안전하게 처리)

---

### 9) 운영 검증 체크리스트

- 컨테이너 상태: `docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep '^dandan-'`
- Nginx 설정: `docker exec dandan-nginx nginx -t`
- 업스트림 대상: `grep -E "server dandan-backend-(blue|green):3000" "$DEPLOY_DIR/docker/nginx/conf.d/app.conf"`
- 퍼블릭 헬스: `curl -fsS "$PUBLIC_BASE_URL/$API_PREFIX/health"`
- 내부 헬스(선택): `docker exec dandan-backend-<color> wget -q -O - http://127.0.0.1:3000/$API_PREFIX/health/docker`

---

### 10) 롤백 방법(요약)

1. `scripts/rollback.sh` 실행(수동)
2. 대상 색상 빌드/기동 → 내부 헬스 → Nginx 업스트림 전환 → 퍼블릭 헬스 → 이전 색상 종료 → 상태 갱신

---

### 11) 팁/권장사항

- cd.yml에서 배포 로그는 아티팩트 업로드 + 서버에도 보존(문제 분석 용이)
- compose/스크립트에서 컨테이너 이름을 고정해 전환/정리 로직을 단순화
- 외부 노출은 Nginx만, DB/Redis/SeaweedFS는 내부 네트워크 전용으로 보안 강화

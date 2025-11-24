# DevOps 인프라 아키텍처 가이드

> 포항철길숲 산책 앱 백엔드의 배포, 인프라, CI/CD 파이프라인에 대한 종합 가이드

## 목차

1. [개요 및 아키텍처](#1-개요-및-아키텍처)
2. [파일 연관성 맵](#2-파일-연관성-맵)
3. [CI/CD 파이프라인](#3-cicd-파이프라인)
4. [배포 스크립트](#4-배포-스크립트)
5. [마이그레이션 스크립트](#5-마이그레이션-스크립트)
6. [Docker Compose 파일](#6-docker-compose-파일)
7. [Dockerfile 설명](#7-dockerfile-설명)
8. [Nginx 설정](#8-nginx-설정)
9. [SeaweedFS 설정](#9-seaweedfs-설정)

---

## 1. 개요 및 아키텍처

### 1.1 전체 시스템 아키텍처

```
┌─────────────────────────────────────────────────────────────────┐
│                        Internet                                  │
└───────────────────────────┬─────────────────────────────────────┘
                            │ HTTPS (8443)
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Nginx (dandan-nginx)                         │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  - SSL Termination (Let's Encrypt)                      │   │
│  │  - HTTP → HTTPS 리다이렉트                               │   │
│  │  - Blue/Green 업스트림 전환                              │   │
│  │  - 정적 미디어 캐싱 (/media/)                            │   │
│  └─────────────────────────────────────────────────────────┘   │
└──────────────┬──────────────────────────────┬───────────────────┘
               │                              │
               ▼                              ▼
┌──────────────────────────┐    ┌──────────────────────────┐
│  Blue App (port 3001)    │ OR │  Green App (port 3002)   │
│  dandan-backend-blue     │    │  dandan-backend-green    │
│  ┌────────────────────┐  │    │  ┌────────────────────┐  │
│  │  NestJS Backend    │  │    │  │  NestJS Backend    │  │
│  │  - REST API        │  │    │  │  - REST API        │  │
│  │  - Health Check    │  │    │  │  - Health Check    │  │
│  └────────────────────┘  │    │  └────────────────────┘  │
└──────────────┬───────────┘    └──────────────┬───────────┘
               │                               │
               └───────────────┬───────────────┘
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Infrastructure Services                         │
│  ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐   │
│  │   PostgreSQL    │ │     Redis       │ │   SeaweedFS     │   │
│  │  dandan-postgres│ │  dandan-redis   │ │ dandan-seaweedfs│   │
│  │    (5432)       │ │    (6379)       │ │   (9000/S3)     │   │
│  └─────────────────┘ └─────────────────┘ └─────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
               ▲
               │ dandan-network (Docker Bridge)
```

### 1.2 Blue-Green 배포 흐름

```
현재 상태: Blue 활성화
┌────────────────────────────────────────────────────────────────┐
│                                                                │
│  [1] 새 버전 빌드    [2] Green 시작     [3] 헬스체크           │
│       ▼                   ▼                  ▼                 │
│  ┌─────────┐         ┌─────────┐        ┌─────────┐           │
│  │  Build  │ ──────► │  Green  │ ─────► │ Health  │           │
│  │  Image  │         │   Up    │        │  Check  │           │
│  └─────────┘         └─────────┘        └─────────┘           │
│                                              │                 │
│                                              ▼ 성공            │
│  [4] Nginx 전환      [5] 외부 헬스체크  [6] Blue 제거          │
│       ▼                   ▼                  ▼                 │
│  ┌─────────┐         ┌─────────┐        ┌─────────┐           │
│  │ Switch  │ ──────► │ Public  │ ─────► │  Blue   │           │
│  │Upstream │         │ Health  │        │  Down   │           │
│  └─────────┘         └─────────┘        └─────────┘           │
│                                                                │
└────────────────────────────────────────────────────────────────┘
결과 상태: Green 활성화
```

### 1.3 CI/CD 파이프라인 흐름

```
┌─────────────────────────────────────────────────────────────────┐
│                     GitHub Repository                            │
└───────────────────────────┬─────────────────────────────────────┘
                            │ Push to main / PR
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              CI Pipeline (ci.yml) - GitHub Hosted               │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  1. Checkout                                              │  │
│  │  2. pnpm install                                          │  │
│  │  3. nx build Ch6-DANDAN-BE                                │  │
│  │  4. Trigger CD (repository_dispatch)                      │  │
│  └──────────────────────────────────────────────────────────┘  │
└───────────────────────────┬─────────────────────────────────────┘
                            │ ci-success event
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              CD Pipeline (cd.yml) - Self-Hosted                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  1. Checkout & 환경 검증                                   │  │
│  │  2. .env 파일 생성 (secrets/vars)                         │  │
│  │  3. 배포 디렉토리 준비 (rsync)                             │  │
│  │  4. Docker 리소스 정리                                     │  │
│  │  5. start-infra.sh 실행                                   │  │
│  │  6. Migration 이미지 빌드 & 실행                           │  │
│  │  7. Seeder 실행 (idempotent)                              │  │
│  │  8. deploy.sh 실행 (Blue-Green)                           │  │
│  │  9. Post-deployment 검증                                   │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. 파일 연관성 맵

### 2.1 배포 시 파일 실행 순서

```
GitHub Push
    │
    ▼
.github/workflows/ci.yml          # 1. 빌드 검증
    │ (repository_dispatch)
    ▼
.github/workflows/cd.yml          # 2. 배포 오케스트레이션
    │
    ├──► scripts/start-infra.sh   # 3. 인프라 기동
    │         │
    │         └──► docker/infra-compose.yml
    │                   │
    │                   ├── PostgreSQL (dandan-postgres)
    │                   ├── Redis (dandan-redis)
    │                   └── SeaweedFS (dandan-seaweedfs)
    │
    ├──► Dockerfile.migration     # 4. 마이그레이션 이미지 빌드
    │         │
    │         └──► scripts/run-migration.ts (pnpm migration:run:prod)
    │
    └──► scripts/deploy.sh        # 5. Blue-Green 배포
              │
              ├──► docker/blue-compose.yml  또는
              │    docker/green-compose.yml
              │         │
              │         └──► Dockerfile (앱 빌드)
              │
              └──► docker/nginx-compose.yml
                        │
                        ├── docker/nginx/nginx.conf
                        └── docker/nginx/conf.d/app.conf
```

### 2.2 파일 카테고리별 분류

| 카테고리 | 파일 | 역할 |
|---------|------|------|
| **CI/CD 워크플로우** | `.github/workflows/ci.yml` | 빌드 검증, CD 트리거 |
| | `.github/workflows/cd.yml` | Self-hosted 배포 오케스트레이션 |
| **배포 스크립트** | `scripts/deploy.sh` | Blue-Green 배포 핵심 로직 |
| | `scripts/rollback.sh` | 이전 버전으로 롤백 |
| | `scripts/start-infra.sh` | 인프라 서비스 기동 |
| **마이그레이션** | `scripts/generate-migration.ts` | Entity 변경 감지 → 마이그레이션 생성 |
| | `scripts/run-migration.ts` | 마이그레이션 실행 |
| | `scripts/revert-migration.ts` | 마이그레이션 롤백 |
| | `scripts/show-migrations.ts` | 마이그레이션 상태 확인 |
| **Docker 이미지** | `Dockerfile` | 프로덕션 앱 이미지 (Multi-stage) |
| | `Dockerfile.migration` | 마이그레이션 전용 이미지 |
| **Docker Compose** | `docker/infra-compose.yml` | 프로덕션 인프라 서비스 |
| | `docker/infra-dev-compose.yml` | 개발용 인프라 서비스 |
| | `docker/blue-compose.yml` | Blue 앱 컨테이너 |
| | `docker/green-compose.yml` | Green 앱 컨테이너 |
| | `docker/nginx-compose.yml` | Nginx 리버스 프록시 |
| **Nginx 설정** | `docker/nginx/nginx.conf` | Nginx 전역 설정 |
| | `docker/nginx/conf.d/app.conf` | 업스트림 및 라우팅 설정 |
| **SeaweedFS** | `docker/seaweedfs/Dockerfile` | SeaweedFS 커스텀 이미지 |
| | `docker/seaweedfs/entrypoint.sh` | S3 인증 설정 렌더링 |
| | `docker/seaweedfs/s3.json.tpl` | IAM 권한 템플릿 |

---

## 3. CI/CD 파이프라인

### 3.1 CI 파이프라인 (`.github/workflows/ci.yml`)

**트리거 조건:**
- `main` 브랜치로 Push
- `main` 브랜치로 향하는 Pull Request

**실행 환경:** GitHub Hosted Runner (ubuntu-latest)

#### 코드 상세 설명

```yaml
name: CI

on:
  pull_request:
    branches: [main]     # PR 생성 시 빌드 검증
  push:
    branches: [main]     # main 머지 시 빌드 후 CD 트리거

permissions:
  contents: write        # repository_dispatch 이벤트 발송에 필요

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      # 1. 소스 코드 체크아웃
      - uses: actions/checkout@v4

      # 2. pnpm 설치 (버전 고정으로 재현성 보장)
      - name: Install pnpm
        uses: pnpm/action-setup@v4
        with:
          version: 10.20.0
          run_install: false

      # 3. Node.js 환경 설정 + pnpm 캐시 활성화
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'pnpm'          # 의존성 캐싱으로 빌드 속도 향상

      # 4. 의존성 설치 (lockfile 기준 정확한 버전)
      - name: Install dependencies
        run: pnpm install --frozen-lockfile --ignore-scripts

      # 5. Nx를 통한 프로덕션 빌드
      - name: Build project
        run: pnpm nx build Ch6-DANDAN-BE

      # 6. 빌드 성공 + main 브랜치인 경우 CD 트리거
      - name: Trigger CD on success
        if: success() && github.ref == 'refs/heads/main'
        uses: peter-evans/repository-dispatch@v3
        with:
          token: ${{ secrets.REPO_DISPATCH_TOKEN }}  # PAT 필요
          event-type: ci-success                      # CD가 수신할 이벤트 타입
```

**핵심 포인트:**
- `frozen-lockfile`: lockfile과 다른 버전 설치 시도 시 실패
- `ignore-scripts`: husky 등 불필요한 lifecycle 스크립트 스킵
- `repository_dispatch`: CI와 CD를 분리하여 Self-hosted 러너에서만 배포 실행

---

### 3.2 CD 파이프라인 (`.github/workflows/cd.yml`)

**트리거 조건:**
- `repository_dispatch` 이벤트 (`ci-success` 타입)

**실행 환경:** Self-Hosted Runner (프로덕션 서버)

#### 단계별 상세 설명

##### Step 1-2: 환경 검증

```yaml
- name: Verify Self-hosted Runner Environment
  run: |
    echo "Runner: $(hostname)"          # 러너 호스트명 확인
    echo "User: $(whoami)"               # 실행 사용자 확인
    echo "Docker: $(docker --version)"   # Docker 버전 확인
    docker compose version || docker-compose --version || true
```

**목적:** Self-hosted 러너 환경이 배포에 필요한 조건을 충족하는지 검증

##### Step 3: 환경 변수 파일 생성

```yaml
- name: Create deployment environment file
  run: |
    cat > .env << 'EOF'
    # ================= Application =================
    HOST=${{ vars.HOST || '0.0.0.0' }}
    NODE_ENV=${{ vars.NODE_ENV }}
    PORT=${{ vars.PORT }}
    # ... (전체 환경 변수)
    EOF
```

**핵심 설계:**
- **Secrets**: 민감 정보 (DB_PASSWORD, JWT_SECRET 등)
- **Vars**: 비민감 설정값 (PORT, LOG_LEVEL 등)
- GitHub Repository Settings에서 `DANDAN-BE-ENV` Environment로 관리

##### Step 4: 필수 변수 검증

```yaml
- name: Validate required variables
  run: |
    check_empty() {
      label="$1"; value="$2";
      if [ -z "$value" ]; then echo "Missing $label"; return 1; fi
    }
    check_empty "secret: DB_PASSWORD" "${{ secrets.DB_PASSWORD }}" || required=1
    # ... 필수 변수 전체 검증
    exit $required
```

**목적:** 배포 전 필수 환경 변수 누락 방지 (Fail-fast)

##### Step 5: 배포 디렉토리 준비

```yaml
- name: Prepare deployment directory
  run: |
    DEPLOY_DIR="/home/${DEPLOY_USER}/deploy/${PROJECT_NAME}_Deployment"
    mkdir -p "$DEPLOY_DIR" "$DEPLOY_DIR/backups" "$DEPLOY_DIR/logs"

    rsync -av --delete \
      --exclude='node_modules' \
      --exclude='.git' \
      --exclude='dist' \
      ./ "$DEPLOY_DIR/"

    cp .env "$DEPLOY_DIR/" && chmod 600 "$DEPLOY_DIR/.env"
```

**rsync 옵션 설명:**
- `-av`: Archive 모드 + Verbose
- `--delete`: 소스에 없는 파일은 대상에서도 삭제
- `--exclude`: 불필요한 디렉토리 제외

##### Step 6-7: 인프라 기동 & 마이그레이션

```yaml
- name: Start Infrastructure Services
  run: ./scripts/start-infra.sh

- name: Build Migration Image
  run: docker build -f Dockerfile.migration -t dandan-migration:latest .

- name: Run Database Migrations
  run: |
    docker run --rm \
      --network dandan-network \     # 인프라와 동일 네트워크
      --env-file .env \
      dandan-migration:latest        # 기본 CMD: pnpm migration:run:prod
```

**핵심:** 마이그레이션을 별도 컨테이너에서 실행하여 앱 컨테이너와 분리

##### Step 8: Blue-Green 배포

```yaml
- name: Run Blue-Green Deployment
  run: |
    ./scripts/deploy.sh 2>&1 | tee "$LOG_FILE"
```

**deploy.sh가 수행하는 작업:**
1. 현재 활성 색상 확인 (Blue/Green)
2. 반대 색상 이미지 빌드 및 시작
3. 내부 헬스체크 (Docker exec)
4. Nginx 업스트림 전환 (`app.conf` 수정)
5. 외부 헬스체크 (Public URL)
6. 이전 색상 컨테이너 제거

##### Step 9: 배포 후 검증

```yaml
- name: Post-deployment Verification
  run: |
    # 1. 컨테이너 상태 확인
    docker ps --format "table {{.Names}}\t{{.Status}}" | grep '^dandan-'

    # 2. Nginx 설정 검증
    docker exec dandan-nginx nginx -t

    # 3. 퍼블릭 헬스체크
    curl -fsS "$PUBLIC_BASE_URL/$API_PREFIX/health"
```

---

## 4. 배포 스크립트

### 4.1 인프라 기동 스크립트 (`scripts/start-infra.sh`)

**목적:** PostgreSQL, Redis, SeaweedFS 인프라 서비스를 시작하고 헬스체크

#### 코드 상세 설명

```bash
#!/usr/bin/env bash
set -Eeuo pipefail  # 에러 발생 시 즉시 중단, 미정의 변수 사용 금지

# 에러 핸들러: 실패 시 라인 번호 출력
trap 'echo "[$(date "+%F %T")] ❌ Infrastructure startup failed at line $LINENO" >&2' ERR
```

**set 옵션 설명:**
- `-E`: ERR trap이 함수/서브쉘에도 상속
- `-e`: 명령 실패 시 스크립트 종료
- `-u`: 미정의 변수 사용 시 에러
- `-o pipefail`: 파이프라인 중 하나라도 실패하면 에러

```bash
# Docker Compose 명령어 감지 (v2 우선)
if docker compose version >/dev/null 2>&1; then
  DOCKER_CMD="docker compose"
elif docker-compose --version >/dev/null 2>&1; then
  DOCKER_CMD="docker-compose"
else
  exit 1
fi
```

**호환성 처리:** Docker Compose V2 (`docker compose`)와 V1 (`docker-compose`) 모두 지원

```bash
# Docker 네트워크 생성 (이미 존재하면 스킵)
if ! docker network ls --format '{{.Name}}' | grep -q "^${NETWORK_NAME}$"; then
  docker network create ${NETWORK_NAME}
fi
```

**외부 네트워크:** 모든 서비스가 동일한 `dandan-network`를 공유

```bash
# SeaweedFS 활성화 여부 확인
SEAWEED_PROFILE_ARGS=""
if grep -Eq '^SEAWEED_FS_ENABLE=(true|1)$' "$ENV_FILE" 2>/dev/null; then
  SEAWEED_PROFILE_ARGS="--profile seaweed"
fi

$DOCKER_CMD --env-file "$ENV_FILE" -f "$INFRA_COMPOSE" $SEAWEED_PROFILE_ARGS up -d
```

**프로파일 활용:** SeaweedFS는 선택적으로 활성화 (환경 변수로 제어)

```bash
# 헬스체크 대기
required_ctns=(dandan-postgres dandan-redis)
for c in "${required_ctns[@]}"; do
  retry "docker inspect -f '{{.State.Health.Status}}' $c | grep -q '^healthy$'" 40 3
done
```

**헬스체크 대기:** 각 컨테이너가 `healthy` 상태가 될 때까지 최대 120초(40회 × 3초) 대기

---

### 4.2 Blue-Green 배포 스크립트 (`scripts/deploy.sh`)

**목적:** 무중단 Blue-Green 배포 수행

#### 주요 로직 흐름

```bash
# 1. 현재 활성 색상 확인
CURRENT="green"
if [ -f "$STATE_FILE" ]; then
  CURRENT="$(tr -d '\r\n' < "$STATE_FILE" | tr 'A-Z' 'a-z')"
fi
[ "$CURRENT" = "green" ] && NEXT="blue" || NEXT="green"
```

**상태 파일 (`current_env`):** 현재 활성화된 색상을 저장

```bash
# 2. 단일 실행 보장 (파일 잠금)
exec 9>"$DEPLOY_DIR/.deploy.lock"
if ! flock -n 9; then
  log "Another deployment is already in progress. Aborting."
  exit 1
fi
```

**동시성 제어:** `flock`으로 배포 중복 실행 방지

```bash
# 3. 신규 색상 빌드 및 기동
if [ "$NEXT" = "blue" ]; then
  $DOCKER_CMD -f "$BLUE_COMPOSE" build --pull
  $DOCKER_CMD --env-file "$ENV_FILE" -f "$BLUE_COMPOSE" up -d
  NEW_CTN="dandan-backend-blue"
else
  $DOCKER_CMD -f "$GREEN_COMPOSE" build --pull
  $DOCKER_CMD --env-file "$ENV_FILE" -f "$GREEN_COMPOSE" up -d
  NEW_CTN="dandan-backend-green"
fi
```

**빌드 옵션:**
- `--pull`: 베이스 이미지 최신 버전 가져오기

```bash
# 4. 내부 헬스체크 (컨테이너 내부에서 직접 확인)
retry "docker exec $NEW_CTN wget -q -O - http://127.0.0.1:3000$INTERNAL_HEALTH_PATH >/dev/null 2>&1" 20 5
```

**내부 헬스체크:** `docker exec`로 컨테이너 내부에서 API 호출

```bash
# 5. Nginx 업스트림 전환 (핵심!)
sed -i -E "s@server dandan-backend-(blue|green):3000;@server $NEW_CTN:3000;@" "$NGINX_CONF"
docker exec dandan-nginx nginx -s reload
```

**업스트림 전환:**
- `app.conf`의 `upstream api_upstream` 블록 수정
- `nginx -s reload`로 무중단 설정 적용

```bash
# 6. 퍼블릭 헬스체크
retry "curl -fsS \"$PUBLIC_HEALTH_URL\" >/dev/null" 20 5
```

**외부 헬스체크:** 실제 사용자 관점에서 API 응답 확인

```bash
# 7. 이전 색상 제거 및 상태 저장
docker rm -f dandan-backend-$CURRENT >/dev/null 2>&1 || true
printf "%s" "$NEXT" > "$STATE_FILE"
```

```bash
# 8. Docker 리소스 정리
docker image prune -a -f --filter "until=168h"  # 1주일 이상 된 이미지 삭제
docker builder prune -f                          # 빌드 캐시 정리
docker network prune -f                          # 미사용 네트워크 정리
```

**리소스 정리:** 디스크 공간 확보를 위한 정기 정리

---

### 4.3 롤백 스크립트 (`scripts/rollback.sh`)

**목적:** 배포 실패 시 이전 버전으로 복구

#### 롤백 흐름

```bash
# 1. 현재/대상 색상 계산 (현재의 반대)
CURRENT="$(cat "$STATE_FILE")"
[ "$CURRENT" = "green" ] && TARGET="blue" || TARGET="green"

# 2. 대상 색상 빌드 및 기동
$DOCKER_CMD -f "$TARGET_COMPOSE" build --pull
$DOCKER_CMD --env-file "$ENV_FILE" -f "$TARGET_COMPOSE" up -d

# 3. 헬스체크
retry "docker exec $TARGET_CTN wget -q -O - http://127.0.0.1:3000$INTERNAL_HEALTH_PATH"

# 4. Nginx 업스트림 전환
sed -i -E "s@server dandan-backend-(blue|green):3000;@server $TARGET_CTN:3000;@" "$NGINX_CONF"
docker exec dandan-nginx nginx -s reload

# 5. 상태 업데이트
printf "%s" "$TARGET" > "$STATE_FILE"
```

**롤백 특징:**
- 이전 이미지가 남아있다면 빠른 롤백 가능
- 그렇지 않으면 git history에서 이전 커밋으로 체크아웃 후 빌드 필요

---

## 5. 마이그레이션 스크립트

### 5.1 마이그레이션 생성 (`scripts/generate-migration.ts`)

**실행 방법:** `pnpm migration:gen <MigrationName>`

**예시:** `pnpm migration:gen AddUserEmailField`

#### 코드 상세 설명

```typescript
// TypeORM DataSource 초기화
import { AppDataSource } from "../apps/Ch6-DANDAN-BE/src/config/typeorm-cli.config";

async function generateMigration() {
  const migrationName = process.argv[2];

  // 이름 검증 (영문자, 숫자만)
  if (!/^[A-Za-z0-9]+$/.test(migrationName)) {
    error("Migration 이름은 영문자와 숫자만 사용할 수 있습니다!");
    process.exit(1);
  }

  await AppDataSource.initialize();

  // Entity와 DB 스키마 차이 감지
  const sqlInMemory = await AppDataSource.driver.createSchemaBuilder().log();

  if (sqlInMemory.upQueries.length === 0) {
    warning("변경사항이 없습니다!");
    return;
  }

  // 마이그레이션 파일 생성
  const timestamp = Date.now();
  const fileName = `${timestamp}-${migrationName}.ts`;
  const filePath = join(process.cwd(), "apps/Ch6-DANDAN-BE/src/database/migrations", fileName);

  // 파일 내용 생성
  const fileContent = `
export class ${migrationName}${timestamp} implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
${sqlInMemory.upQueries.map((q) => `        await queryRunner.query(\`${q.query}\`);`).join("\n")}
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
${sqlInMemory.downQueries.map((q) => `        await queryRunner.query(\`${q.query}\`);`).join("\n")}
    }
}`;

  await writeFile(filePath, fileContent, "utf-8");
}
```

**TypeORM CLI 문제 해결:**
- TypeORM CLI의 hang 문제를 해결하기 위한 커스텀 스크립트
- DataSource를 직접 초기화하고 `driver.createSchemaBuilder().log()`로 변경사항 감지

---

### 5.2 마이그레이션 실행 (`scripts/run-migration.ts`)

**실행 방법:**
- 개발: `pnpm migration:run`
- 프로덕션: `pnpm migration:run:prod`

```typescript
async function runMigrations() {
  const isFake = process.argv.includes("--fake");

  await AppDataSource.initialize();

  // 트랜잭션 내에서 모든 마이그레이션 실행
  const migrations = await AppDataSource.runMigrations({
    transaction: "all",  // 전체를 하나의 트랜잭션으로
    fake: isFake,        // --fake: 실행 없이 기록만
  });

  if (migrations.length === 0) {
    warning("실행할 Migration이 없습니다.");
  } else {
    success(`${migrations.length}개의 Migration 실행 완료!`);
  }
}
```

**트랜잭션 옵션:**
- `"all"`: 모든 마이그레이션을 하나의 트랜잭션으로 (원자성 보장)
- `"each"`: 각 마이그레이션마다 별도 트랜잭션
- `"none"`: 트랜잭션 없음

---

### 5.3 마이그레이션 롤백 (`scripts/revert-migration.ts`)

**실행 방법:**
- 개발: `pnpm migration:revert`
- 프로덕션: `pnpm migration:revert:prod`

```typescript
async function revertMigration() {
  await AppDataSource.initialize();

  // 가장 최근 마이그레이션 하나만 롤백
  await AppDataSource.undoLastMigration({
    transaction: "all",
    fake: isFake,
  });

  success("Migration 되돌리기 완료!");
}
```

**주의사항:**
- 한 번에 하나의 마이그레이션만 롤백
- 여러 개 롤백 시 반복 실행 필요

---

### 5.4 마이그레이션 상태 확인 (`scripts/show-migrations.ts`)

**실행 방법:** `pnpm migration:status`

```typescript
async function showMigrations() {
  await AppDataSource.initialize();

  // 모든 마이그레이션 파일 목록
  const allMigrations = AppDataSource.migrations;

  // DB에서 실행된 마이그레이션 조회
  const queryRunner = AppDataSource.createQueryRunner();
  const executedMigrations = await queryRunner.query(
    'SELECT * FROM "migrations" ORDER BY "id" ASC'
  );

  const executedNames = new Set(executedMigrations.map((m) => m.name));

  // 상태 출력
  for (const migration of allMigrations) {
    if (executedNames.has(migration.name)) {
      log(`✓ ${migration.name}`, colors.green);   // 실행됨
    } else {
      log(`⏳ ${migration.name}`, colors.yellow); // 대기 중
    }
  }
}
```

**출력 예시:**
```
✓ InitialMigration1699999999999
✓ AddUserTable1700000000000
⏳ AddEmailColumn1700000000001
```

---

## 6. Docker Compose 파일

### 6.1 인프라 서비스 (프로덕션: `docker/infra-compose.yml`)

#### PostgreSQL

```yaml
postgres:
  image: postgres:15-alpine
  container_name: dandan-postgres
  environment:
    POSTGRES_USER: ${DB_USERNAME}
    POSTGRES_PASSWORD: ${DB_PASSWORD}
    POSTGRES_DB: ${DB_DATABASE}
    POSTGRES_INITDB_ARGS: "--auth-host=scram-sha-256"  # 보안 강화 인증
  ports:
    - "127.0.0.1:5432:5432"  # 로컬에서만 접근 가능
  volumes:
    - postgres-data:/var/lib/postgresql/data
    - ./init-scripts:/docker-entrypoint-initdb.d/  # 초기화 스크립트
  healthcheck:
    test: ["CMD-SHELL", "pg_isready -U ${DB_USERNAME} -d ${DB_DATABASE}"]
    interval: 10s
    timeout: 5s
    retries: 5
    start_period: 30s
```

**보안 설정:**
- `127.0.0.1:5432:5432`: 외부에서 직접 접근 불가 (localhost만)
- `scram-sha-256`: PostgreSQL 15 기본 인증 방식 (MD5보다 안전)

#### Redis

```yaml
redis:
  image: redis:7-alpine
  container_name: dandan-redis
  command: sh -c 'redis-server --appendonly yes --requirepass "${REDIS_PASSWORD}"'
  healthcheck:
    test: ["CMD-SHELL", "redis-cli --no-auth-warning -a \"${REDIS_PASSWORD}\" ping | grep -q PONG && redis-cli --no-auth-warning -a \"${REDIS_PASSWORD}\" info persistence | grep -q 'loading:0'"]
```

**설정 설명:**
- `--appendonly yes`: AOF(Append Only File) 영속성 활성화
- `--requirepass`: 인증 활성화
- 헬스체크: PING 응답 + 데이터 로딩 완료 확인

#### SeaweedFS

```yaml
seaweedfs:
  build: ./seaweedfs
  container_name: dandan-seaweedfs
  profiles:
    - seaweed  # 선택적 활성화 (--profile seaweed)
  command: >-
    server
    -dir=${SEAWEED_DATA_DIR:-/data/seaweed}
    -filer
    -master.defaultReplication=${SEAWEED_REPLICATION:-000}
    -s3
    -s3.port=${SEAWEED_FILER_S3_PORT:-9000}
    -s3.config=/etc/seaweedfs/s3.json
```

**SeaweedFS 역할:**
- S3 호환 오브젝트 스토리지 (프로필 이미지, 산책 사진 저장)
- `-filer`: 파일 시스템 인터페이스 활성화
- `-s3`: S3 API 게이트웨이 활성화

---

### 6.2 인프라 서비스 (개발: `docker/infra-dev-compose.yml`)

**프로덕션과의 차이점:**

| 항목 | 프로덕션 | 개발 |
|-----|---------|-----|
| 컨테이너 이름 | `dandan-postgres` | `dandan-postgres-dev` |
| env_file | `../.env` | `../.env.development` |
| 볼륨 | `postgres-data` | `postgres-dev-data` |
| 보안 옵션 | 없음 | `no-new-privileges:true` |
| 포트 외부 노출 | 로컬만 | 로컬만 |

**사용 방법:**
```bash
cd docker
docker network create dandan-network  # 최초 1회
docker compose -f infra-dev-compose.yml --env-file ../.env.development up -d
```

---

### 6.3 애플리케이션 컨테이너 (`docker/blue-compose.yml`, `docker/green-compose.yml`)

두 파일은 `container_name`만 다르고 나머지는 동일:

```yaml
services:
  backend:
    build:
      context: ..
      dockerfile: ./Dockerfile
    image: dandan-backend:latest
    container_name: dandan-backend-blue  # 또는 dandan-backend-green
    env_file:
      - ../.env
    environment:
      PORT: 3000
    networks:
      - dandan-network
    restart: unless-stopped
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "3"
    healthcheck:
      test: ["CMD", "sh", "-c", "wget -q -O - http://127.0.0.1:3000/$${API_PREFIX:-api/v1}/health/docker >/dev/null 2>&1 || exit 1"]
      interval: 15s
      timeout: 5s
      retries: 10
      start_period: 30s
```

**설정 설명:**
- `context: ..`: 프로젝트 루트에서 빌드 (Dockerfile은 루트에 위치)
- `restart: unless-stopped`: 수동 중지 외에는 항상 재시작
- `logging`: JSON 로그, 10MB × 3개 파일 로테이션
- `healthcheck`: `/api/v1/health/docker` 엔드포인트로 앱 상태 확인

**`$${API_PREFIX}` 설명:**
- Docker Compose에서 `$$`는 리터럴 `$` (환경 변수 치환 방지)
- 컨테이너 내부에서 `${API_PREFIX}`로 해석됨

---

### 6.4 Nginx 컨테이너 (`docker/nginx-compose.yml`)

```yaml
services:
  nginx:
    image: nginx:1.25-alpine
    container_name: dandan-nginx
    ports:
      - "8080:80"    # HTTP (리다이렉트용)
      - "8443:443"   # HTTPS
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/conf.d:/etc/nginx/conf.d:rw      # 배포 시 수정됨
      - ${NGINX_SSL_CERT_PATH}:/etc/ssl/certs/fullchain.pem:ro
      - ${NGINX_SSL_KEY_PATH}:/etc/ssl/private/privkey.pem:ro
      - ../logs/nginx:/var/log/nginx
```

**볼륨 마운트 설명:**
- `conf.d:rw`: deploy.sh가 `app.conf` 수정 (업스트림 전환)
- SSL 인증서: 호스트 시스템의 Let's Encrypt 인증서 마운트
- 로그: 호스트에서 로그 확인 가능

---

## 7. Dockerfile 설명

### 7.1 애플리케이션 Dockerfile (`Dockerfile`)

**빌드 전략:** Multi-stage 빌드 (이미지 크기 최적화)

#### Stage 1: Base (빌드 환경)

```dockerfile
FROM node:22-alpine AS base

# 네이티브 모듈 컴파일 도구 설치
RUN apk add --no-cache libc6-compat python3 make g++

# pnpm 버전 고정 설치
RUN npm install -g pnpm@10.20.0

WORKDIR /app

# 의존성 설치 (캐시 최적화: 소스 복사 전 lock 파일만 먼저 복사)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

ENV CI=true
ENV HUSKY=0

# 의존성 설치 (빌드 의존성 포함)
RUN pnpm install --frozen-lockfile --ignore-scripts

# 나머지 소스 복사 (설치 후 복사로 캐시 활용)
COPY . .

# Nx로 프로덕션 빌드
RUN pnpm nx build Ch6-DANDAN-BE --configuration=production
```

**캐시 최적화:**
1. lock 파일만 먼저 복사 → 의존성 설치
2. 소스 코드 복사
3. 빌드

소스 코드만 변경 시 의존성 설치 레이어는 캐시 재사용

#### Stage 2: Production (런타임 환경)

```dockerfile
FROM node:22-alpine AS production

# 보안: 비-루트 사용자 생성
RUN addgroup -g 1001 -S nodejs && adduser -S nestjs -u 1001

WORKDIR /app

RUN npm install -g pnpm@10.20.0

# 패키지 파일 복사
COPY --from=base --chown=nestjs:nodejs /app/package.json ./
COPY --from=base --chown=nestjs:nodejs /app/pnpm-lock.yaml ./
COPY --from=base --chown=nestjs:nodejs /app/pnpm-workspace.yaml ./

# 프로덕션 의존성만 설치
ENV NODE_ENV=production
RUN pnpm install --frozen-lockfile --ignore-scripts --prod

# 로그 디렉토리 생성
RUN mkdir -p /app/logs && chown -R nestjs:nodejs /app

# 빌드 결과물만 복사 (devDependencies, 소스 제외)
COPY --from=base --chown=nestjs:nodejs /app/dist ./dist

# 비-루트 사용자로 실행
USER nestjs

EXPOSE 3000
```

**보안 강화:**
- `nestjs` 사용자로 실행 (UID 1001)
- 프로덕션 의존성만 설치 (`--prod`)
- 소스 코드 미포함 (빌드 결과물만)

#### HEALTHCHECK

```dockerfile
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD ["node","-e","const http=require('http');..."]
```

**헬스체크 로직:**
- `/api/v1/health/docker` 엔드포인트 호출
- 30초 간격, 40초 시작 대기, 3회 재시도

#### 최종 커맨드

```dockerfile
CMD ["node", "dist/apps/Ch6-DANDAN-BE/main.js"]
```

**직접 실행:** `pnpm start:prod` 대신 빌드된 JS 직접 실행 (오버헤드 감소)

---

### 7.2 마이그레이션 Dockerfile (`Dockerfile.migration`)

```dockerfile
FROM node:22-alpine

RUN apk add --no-cache libc6-compat
RUN npm install -g pnpm@10.20.0

WORKDIR /app

# Nx 설정 + 소스 복사
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY nx.json tsconfig.base.json ./
COPY apps ./apps
COPY scripts ./scripts

# 전체 의존성 설치 (ts-node, typescript 필요)
ENV CI=true
ENV HUSKY=0
RUN pnpm install --frozen-lockfile --ignore-scripts

# 기본 명령: 마이그레이션 실행
CMD ["pnpm", "migration:run:prod"]
```

**앱 이미지와의 차이:**
- Single-stage (빌드 분리 불필요)
- devDependencies 포함 (ts-node, typescript 필요)
- TypeScript 소스 직접 실행 (`ts-node`)

---

## 8. Nginx 설정

### 8.1 전역 설정 (`docker/nginx/nginx.conf`)

```nginx
user  nginx;
worker_processes auto;  # CPU 코어 수에 맞게 자동 조정
error_log /var/log/nginx/error.log warn;
pid        /var/run/nginx.pid;

events {
  worker_connections 1024;  # 워커당 최대 동시 연결
}

http {
  include       /etc/nginx/mime.types;
  default_type  application/octet-stream;

  # 커스텀 로그 포맷 (업스트림 응답 시간 포함)
  log_format main '$remote_addr - $remote_user [$time_local] "$request" '
                  '$status $body_bytes_sent "$http_referer" '
                  '"$http_user_agent" "$http_x_forwarded_for" '
                  'rt=$request_time uct="$upstream_connect_time" '
                  'uht="$upstream_header_time" urt="$upstream_response_time"';

  # 보안
  server_tokens off;  # 버전 정보 숨김

  # 성능
  sendfile        on;
  tcp_nopush      on;
  tcp_nodelay     on;
  keepalive_timeout  65;

  # 프록시 타임아웃
  proxy_connect_timeout 5s;
  proxy_send_timeout    60s;
  proxy_read_timeout    60s;

  # 클라이언트 요청 크기 제한
  client_max_body_size        50m;   # 파일 업로드 허용 크기

  # Gzip 압축
  gzip on;
  gzip_vary on;
  gzip_proxied any;
  gzip_comp_level 6;
  gzip_min_length 1024;
  gzip_types
      text/plain text/css text/xml text/javascript
      application/json application/javascript
      application/xml image/svg+xml;

  include /etc/nginx/conf.d/*.conf;
}
```

**로그 포맷 필드 설명:**
- `rt`: 전체 요청 처리 시간
- `uct`: 업스트림 연결 시간
- `uht`: 업스트림 헤더 수신 시간
- `urt`: 업스트림 응답 시간

---

### 8.2 앱 라우팅 설정 (`docker/nginx/conf.d/app.conf`)

#### 업스트림 정의

```nginx
upstream api_upstream {
  server dandan-backend-green:3000;  # deploy.sh가 blue/green으로 치환
  keepalive 64;                       # 연결 풀 유지
}

upstream seaweedfs_upstream {
  server dandan-seaweedfs:9000;
  keepalive 32;
}
```

**Blue-Green 전환 포인트:**
- deploy.sh가 `server dandan-backend-green:3000;` 또는 `server dandan-backend-blue:3000;`으로 치환
- `nginx -s reload`로 무중단 적용

#### HTTP → HTTPS 리다이렉트

```nginx
server {
  listen 80;
  server_name _;
  return 301 https://$host:8443$request_uri;
}
```

**포트 설명:**
- 외부 포트 8443 사용 (표준 443 대신)
- 리다이렉트 시에도 8443 포트 포함

#### HTTPS 서버

```nginx
server {
  listen 443 ssl;
  http2 on;
  server_name _;

  ssl_certificate     /etc/ssl/certs/fullchain.pem;
  ssl_certificate_key /etc/ssl/private/privkey.pem;

  # 정적 미디어 (SeaweedFS)
  location /media/ {
    proxy_cache_valid 200 365d;
    add_header Cache-Control "public, max-age=31536000, immutable";
    proxy_pass http://seaweedfs_upstream/media/;
  }

  # API 요청
  location / {
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_pass http://api_upstream;
  }

  # 헬스체크 (별도 location)
  location /api/v1/health {
    proxy_pass http://api_upstream;
  }
}
```

**프록시 헤더 설명:**
- `X-Real-IP`: 클라이언트 실제 IP
- `X-Forwarded-For`: 프록시 체인 IP 목록
- `X-Forwarded-Proto`: 원본 프로토콜 (https)
- `Upgrade/Connection`: WebSocket 지원

**미디어 캐싱:**
- 이미지 등 정적 파일은 1년 캐시 (`365d`)
- `immutable`: 브라우저에게 파일이 변경되지 않음을 알림

---

## 9. SeaweedFS 설정

### 9.1 커스텀 이미지 (`docker/seaweedfs/Dockerfile`)

```dockerfile
FROM chrislusf/seaweedfs:latest

USER root

# envsubst 설치 (환경 변수 치환용)
RUN apk add --no-cache gettext
```

**목적:** 컨테이너 시작 시 S3 인증 설정을 동적으로 생성하기 위해 `envsubst` 필요

---

### 9.2 엔트리포인트 스크립트 (`docker/seaweedfs/entrypoint.sh`)

```bash
#!/usr/bin/env sh
set -eu

# 필수 환경변수 검증
: "${STORAGE_ACCESS_KEY:?STORAGE_ACCESS_KEY is required}"
: "${STORAGE_SECRET_KEY:?STORAGE_SECRET_KEY is required}"

# 선택 환경변수 기본값
SEAWEED_IAM_USER="${SEAWEED_IAM_USER:-prod}"
export SEAWEED_IAM_USER

OUT=/etc/seaweedfs/s3.json
TPL=/etc/seaweedfs/s3.json.tpl

mkdir -p /etc/seaweedfs

# 템플릿 치환 (지정 변수만)
envsubst '${SEAWEED_IAM_USER},${STORAGE_ACCESS_KEY},${STORAGE_SECRET_KEY}' < "$TPL" > "$OUT"

# 치환 검증
if grep -q '\${[A-Za-z_]' "$OUT"; then
  echo "[ERROR] variables were not substituted properly" >&2
  exit 1
fi

echo "[INFO] rendered s3.json at $OUT"

# SeaweedFS 실행
exec weed "$@"
```

**스크립트 흐름:**
1. 필수 환경변수 검증 (`STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY`)
2. 템플릿 파일을 환경변수로 치환하여 `s3.json` 생성
3. 치환 검증 (남은 `${...}` 토큰 확인)
4. `weed` 명령 실행 (Docker Compose의 `command` 인수 전달)

---

### 9.3 IAM 설정 템플릿 (`docker/seaweedfs/s3.json.tpl`)

```json
{
  "identities": [
    {
      "name": "anonymous",
      "actions": ["Read"]
    },
    {
      "name": "${SEAWEED_IAM_USER}",
      "credentials": [
        {
          "accessKey": "${STORAGE_ACCESS_KEY}",
          "secretKey": "${STORAGE_SECRET_KEY}"
        }
      ],
      "actions": ["Admin", "Read", "Write", "List"]
    }
  ]
}
```

**권한 설정:**
- `anonymous`: 읽기만 가능 (공개 이미지 접근용)
- `${SEAWEED_IAM_USER}`: 모든 권한 (앱에서 업로드/삭제에 사용)

**렌더링 결과 예시:**
```json
{
  "identities": [
    { "name": "anonymous", "actions": ["Read"] },
    {
      "name": "prod",
      "credentials": [{ "accessKey": "myAccessKey", "secretKey": "mySecretKey" }],
      "actions": ["Admin", "Read", "Write", "List"]
    }
  ]
}
```

---

## 부록: 자주 사용하는 명령어

### 로컬 개발 환경

```bash
# 인프라 시작
cd docker
docker network create dandan-network  # 최초 1회
docker compose -f infra-dev-compose.yml --env-file ../.env.development up -d

# 인프라 중지 (데이터 유지)
docker compose -f infra-dev-compose.yml --env-file ../.env.development down

# 인프라 초기화 (데이터 삭제)
docker compose -f infra-dev-compose.yml --env-file ../.env.development down -v
```

### 마이그레이션

```bash
# 상태 확인
pnpm migration:status

# 마이그레이션 생성
pnpm migration:gen AddNewColumn

# 마이그레이션 실행
pnpm migration:run

# 마이그레이션 롤백
pnpm migration:revert
```

### 프로덕션 관리

```bash
# 컨테이너 상태 확인
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep '^dandan-'

# 특정 컨테이너 로그
docker logs -f dandan-backend-blue --tail=100
docker logs -f dandan-nginx --tail=100

# 수동 롤백
cd ~/deploy/PFW_Deployment
./scripts/rollback.sh

# Nginx 설정 테스트
docker exec dandan-nginx nginx -t

# Nginx 설정 리로드
docker exec dandan-nginx nginx -s reload
```

---

## 변경 이력

| 날짜 | 변경 내용 | 작성자 |
|-----|----------|-------|
| 2024-XX-XX | 최초 작성 | Claude |

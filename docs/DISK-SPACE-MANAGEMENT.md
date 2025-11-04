# Docker 디스크 공간 장기 관리 전략

## 문제 상황
프로덕션 서버에서 Docker 빌드 중 "No space left on device" 에러 발생

**원인**:
- 반복된 빌드로 누적된 Docker 이미지 (migration image 1.5GB+)
- 사용하지 않는 컨테이너, 볼륨, 빌드 캐시
- Blue-Green 배포로 인한 이미지 중복 (blue/green 버전)

---

## 장기 해결책

### 1. CD 파이프라인 자동 정리 (가장 추천) ✅

**방법**: 배포 시작 전 오래된 리소스를 자동으로 정리

**장점**:
- 완전 자동화 (사람 개입 불필요)
- 배포 실패 사전 예방
- 즉시 적용 가능

**구현**: `.github/workflows/cd.yml`에 추가

```yaml
# Prepare deployment directory 단계 직후에 추가
- name: Clean up Docker resources
  run: |
    echo "🧹 Cleaning up old Docker resources..."

    # 1. 정지된 컨테이너 삭제
    docker container prune -f

    # 2. 사용하지 않는 이미지 삭제 (dangling images)
    docker image prune -f

    # 3. 1주일 이상 된 이미지 삭제 (migration, app images)
    docker image prune -a -f --filter "until=168h"

    # 4. 빌드 캐시 정리 (1GB 이상만 유지)
    docker builder prune -f --filter "until=24h"

    # 5. 사용하지 않는 볼륨 삭제
    docker volume prune -f

    # 6. 디스크 사용량 확인
    echo "💾 Disk usage after cleanup:"
    df -h / | grep -E '^Filesystem|/$'

    echo "✅ Docker cleanup completed"
  timeout-minutes: 3
```

**예상 효과**: 매 배포마다 3-5GB 확보

---

### 2. 배포 스크립트에 자동 정리 추가

**방법**: `deploy.sh` 끝에 정리 로직 추가

**장점**:
- CD 실패 시에도 로컬 실행 가능
- 배포 완료 후 즉시 정리

**구현**: `scripts/deploy.sh` 맨 끝에 추가

```bash
# 11) 이미지 정리
log "Cleanup old images"
docker image prune -f >/dev/null 2>&1 || true

# 아래 내용으로 대체:
log "Cleanup Docker resources"

# 1주일 이상 된 이미지 삭제
docker image prune -a -f --filter "until=168h" >/dev/null 2>&1 || true

# dangling 빌드 캐시 삭제
docker builder prune -f >/dev/null 2>&1 || true

# 사용하지 않는 네트워크 삭제 (dandan-network 제외)
docker network prune -f >/dev/null 2>&1 || true

log "Cleanup completed"
```

---

### 3. Cron Job으로 주기적 정리 (추가 안전장치)

**방법**: 매일 새벽 자동 정리

**장점**:
- 배포 외 시간에도 공간 확보
- 서버 전체 Docker 리소스 관리

**구현**: 서버에 crontab 등록

```bash
# 서버에서 실행
sudo crontab -e

# 추가 내용 (매일 새벽 3시)
0 3 * * * /usr/bin/docker system prune -a -f --filter "until=168h" >> /var/log/docker-cleanup.log 2>&1
```

또는 별도 스크립트 생성: `scripts/docker-cleanup-cron.sh`

```bash
#!/usr/bin/env bash
set -euo pipefail

LOG_FILE="/var/log/docker-cleanup.log"

log() {
  echo "[$(date '+%F %T')] $*" | tee -a "$LOG_FILE"
}

log "Starting Docker cleanup cron job"

# 1주일 이상 된 리소스 삭제
docker system prune -a -f --filter "until=168h" >> "$LOG_FILE" 2>&1

# 빌드 캐시 정리
docker builder prune -a -f --filter "until=72h" >> "$LOG_FILE" 2>&1

# 디스크 사용량 기록
log "Disk usage after cleanup:"
df -h / | grep -E '^Filesystem|/$' | tee -a "$LOG_FILE"

log "Docker cleanup completed"
```

**Crontab 등록**:
```bash
0 3 * * * /home/brandnew/deploy/PFW_Deployment/scripts/docker-cleanup-cron.sh
```

---

### 4. Docker 빌드 최적화 (근본 해결)

**방법**: Migration 이미지 크기 줄이기

**현재 문제**:
- `Dockerfile.migration`이 전체 node_modules 포함 (1.5GB+)
- devDependencies 모두 설치

**최적화 방안**:

#### Option A: Multi-stage Build
```dockerfile
# Stage 1: Build dependencies
FROM node:22-alpine AS deps
RUN apk add --no-cache libc6-compat
RUN npm install -g pnpm@10.20.0
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY nx.json tsconfig.base.json ./
COPY apps/Ch6-DANDAN-BE/package.json apps/Ch6-DANDAN-BE/
RUN pnpm install --frozen-lockfile --ignore-scripts

# Stage 2: Runtime
FROM node:22-alpine
RUN apk add --no-cache libc6-compat
RUN npm install -g pnpm@10.20.0
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/Ch6-DANDAN-BE/node_modules ./apps/Ch6-DANDAN-BE/node_modules
COPY apps ./apps
COPY scripts ./scripts
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY nx.json tsconfig.base.json ./

CMD ["pnpm", "migration:run:prod"]
```

**예상 효과**: 이미지 크기 1.5GB → 800MB

#### Option B: Production-only Dependencies
```dockerfile
# Install only production dependencies
RUN pnpm install --frozen-lockfile --prod --ignore-scripts

# Then install only migration-required dev dependencies
RUN pnpm add -D typescript ts-node tsconfig-paths @types/node
```

**예상 효과**: 이미지 크기 1.5GB → 600MB

---

### 5. 디스크 공간 모니터링 및 알림

**방법**: 디스크 사용량 80% 이상 시 알림

**구현**: `scripts/check-disk-space.sh`

```bash
#!/usr/bin/env bash
set -euo pipefail

THRESHOLD=80
USAGE=$(df / | tail -1 | awk '{print $5}' | sed 's/%//')

if [ "$USAGE" -ge "$THRESHOLD" ]; then
  echo "⚠️  WARNING: Disk usage is ${USAGE}% (threshold: ${THRESHOLD}%)"
  echo "Current disk usage:"
  df -h /
  echo ""
  echo "Docker disk usage:"
  docker system df
  exit 1
else
  echo "✅ Disk usage is ${USAGE}% (threshold: ${THRESHOLD}%)"
fi
```

**CD에 추가**:
```yaml
- name: Check disk space
  run: |
    chmod +x scripts/check-disk-space.sh
    ./scripts/check-disk-space.sh
```

---

## 추천 구성 (단계별 적용)

### 즉시 적용 (5분)
1. ✅ CD 파이프라인에 자동 정리 단계 추가
2. ✅ `deploy.sh`에 정리 로직 강화

### 단기 적용 (1일)
3. ✅ Cron job 설정
4. ✅ 디스크 공간 모니터링 추가

### 중기 최적화 (1주)
5. ✅ Migration 이미지 Multi-stage Build 적용
6. ✅ 로그 파일 정리 스크립트 추가

---

## 적용 후 예상 결과

| 항목 | 적용 전 | 적용 후 |
|------|---------|---------|
| 배포당 이미지 누적 | 3-5GB | 0GB (자동 정리) |
| Migration 이미지 크기 | 1.5GB | 600-800MB |
| 디스크 풀 위험 | 높음 (주 1회) | 낮음 (월 1회 이하) |
| 관리 작업 | 수동 | 자동 |

---

## 체크리스트

- [ ] CD 파이프라인에 "Clean up Docker resources" 단계 추가
- [ ] `deploy.sh`의 정리 로직 강화
- [ ] `docker-cleanup-cron.sh` 생성 및 crontab 등록
- [ ] `check-disk-space.sh` 생성 및 CD에 추가
- [ ] Migration 이미지 Multi-stage Build 적용 (선택)
- [ ] 1주일 후 디스크 사용량 모니터링

---

## 참고: 긴급 복구 명령어

디스크가 다시 가득 찬 경우:

```bash
# 모든 Docker 리소스 삭제 (인프라 제외)
docker ps -a | grep -v "dandan-postgres\|dandan-redis\|dandan-seaweedfs\|dandan-nginx" | awk '{print $1}' | xargs -r docker rm -f

# 모든 이미지 삭제 (현재 실행 중인 것 제외)
docker image prune -a -f

# 빌드 캐시 전체 삭제
docker builder prune -a -f

# 시스템 전체 정리 (볼륨 포함)
docker system prune -a --volumes -f
```

**주의**: 실행 중인 서비스는 보존됩니다.
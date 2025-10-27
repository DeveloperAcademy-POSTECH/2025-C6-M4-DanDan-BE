#!/usr/bin/env bash
set -Eeuo pipefail

# 실패 시 라인 번호와 간단 메시지 출력
trap 'echo "[$(date "+%F %T")] ❌ Deployment failed at line $LINENO" >&2' ERR

# 1) 경로/상수
DEPLOY_DIR="${DEPLOY_DIR:-$(pwd)}"          # 환경변수 우선, 없으면 현재 디렉터리
ENV_FILE="$DEPLOY_DIR/.env"

# docker compose 우선 사용, 미존재 시 docker-compose 폴백
if docker compose version >/dev/null 2>&1; then
  DOCKER_CMD="docker compose"
elif docker-compose --version >/dev/null 2>&1; then
  DOCKER_CMD="docker-compose"
else
  echo "docker compose / docker-compose is not available on this runner" >&2
  exit 1
fi
NETWORK_NAME="dandan-network"               # 네트워크명 교체
NGINX_COMPOSE="$DEPLOY_DIR/docker/nginx-compose.yml"
INFRA_COMPOSE="$DEPLOY_DIR/docker/infra-compose.yml"
BLUE_COMPOSE="$DEPLOY_DIR/docker/blue-compose.yml"
GREEN_COMPOSE="$DEPLOY_DIR/docker/green-compose.yml"
NGINX_CONF="$DEPLOY_DIR/docker/nginx/conf.d/app.conf"
STATE_FILE="$DEPLOY_DIR/current_env"
PUBLIC_HEALTH_URL="${PUBLIC_BASE_URL:-$(grep '^PUBLIC_BASE_URL=' "$ENV_FILE" | cut -d'=' -f2)}/${API_PREFIX:-api/v1}/health"
INTERNAL_HEALTH_PATH="/${API_PREFIX:-api/v1}/health/docker"

log() { echo "[$(date '+%F %T')] $*"; }
retry() { local n=0; local max=${2:-10}; local wait=${3:-5}; until eval "$1"; do n=$((n+1)); [ $n -ge $max ] && return 1; sleep $wait; done; }

[ -f "$ENV_FILE" ] || { echo ".env not found in $DEPLOY_DIR"; exit 1; }

# 단일 실행 보장을 위한 파일 잠금(가능 시)
if command -v flock >/dev/null 2>&1; then
  exec 9>"$DEPLOY_DIR/.deploy.lock"
  if ! flock -n 9; then
    log "Another deployment is already in progress. Aborting."
    exit 1
  fi
fi

# 2) 네트워크 보장
if ! docker network ls --format '{{.Name}}' | grep -q "^${NETWORK_NAME}$"; then
  log "Create network ${NETWORK_NAME}"; docker network create ${NETWORK_NAME}; fi

# 3) 인프라 기동 + 헬스
SEAWEED_PROFILE_ARGS=""
if grep -Eq '^SEAWEED_FS_ENABLE=(true|1)$' "$ENV_FILE" 2>/dev/null; then
  SEAWEED_PROFILE_ARGS="--profile seaweed"
fi
log "Starting infra"; $DOCKER_CMD --env-file "$ENV_FILE" -f "$INFRA_COMPOSE" $SEAWEED_PROFILE_ARGS up -d
# 모든 핵심 인프라 컨테이너가 healthy 상태가 될 때까지 대기
required_ctns=(dandan-postgres dandan-redis)
if grep -Eq '^SEAWEED_FS_ENABLE=(true|1)$' "$ENV_FILE" 2>/dev/null; then
  required_ctns+=(dandan-seaweedfs)
fi
for c in "${required_ctns[@]}"; do
  log "Waiting healthy: $c"
  retry "docker inspect -f '{{.State.Health.Status}}' $c 2>/dev/null | grep -q '^healthy$'" 40 3 || { log "$c health failed"; exit 1; }
done


# 5) 현재 색상 → 다음 색상 결정
CURRENT="green"
if [ -f "$STATE_FILE" ]; then
  CURRENT="$(tr -d '\r\n' < "$STATE_FILE" | tr 'A-Z' 'a-z')"
fi
[ "$CURRENT" = "green" ] && NEXT="blue" || NEXT="green"
log "Current=$CURRENT, Next=$NEXT"

# 6) 신규 색상 빌드/기동
if [ "$NEXT" = "blue" ]; then
  $DOCKER_CMD -f "$BLUE_COMPOSE" build --pull
  $DOCKER_CMD --env-file "$ENV_FILE" -f "$BLUE_COMPOSE" up -d
  NEW_CTN="dandan-backend-blue"
else
  $DOCKER_CMD -f "$GREEN_COMPOSE" build --pull
  $DOCKER_CMD --env-file "$ENV_FILE" -f "$GREEN_COMPOSE" up -d
  NEW_CTN="dandan-backend-green"
fi

# up 직후 상태/로그
log "Containers after app up (dandan-*)"
docker ps -a --format "table {{.Names}}\t{{.Status}}\t{{.Networks}}" | grep -E '^dandan-' || true
log "Recent logs of new app ($NEW_CTN)"
docker logs --tail=80 "$NEW_CTN" 2>/dev/null || true

# 7) 내부 헬스 확인
log "Waiting new app health"
retry "docker exec $NEW_CTN wget -q -O - http://127.0.0.1:3000$INTERNAL_HEALTH_PATH >/dev/null 2>&1" 20 5 || { log "New app internal health failed"; exit 1; }

# 8) Nginx 업스트림 전환
log "Switch nginx upstream to $NEW_CTN"
sed -i -E "s@server dandan-backend-(blue|green):3000;@server $NEW_CTN:3000;@" "$NGINX_CONF"

# Nginx 상태에 따라 reload 또는 최초 기동
if docker ps --format '{{.Names}}' | grep -q '^dandan-nginx$'; then
  log "Reload nginx with new upstream"
  docker exec dandan-nginx nginx -t
  retry "docker exec dandan-nginx nginx -s reload >/dev/null 2>&1" 5 2 || { log "nginx reload failed"; exit 1; }
else
  log "Start nginx for the first time"
  # SSL 인증서/키 파일이 호스트에 존재하는지 사전 검증 (.env 값 기준)
  HOST_CERT_PATH="$(grep '^NGINX_SSL_CERT_PATH=' "$ENV_FILE" | cut -d'=' -f2)"
  HOST_KEY_PATH="$(grep '^NGINX_SSL_KEY_PATH=' "$ENV_FILE" | cut -d'=' -f2)"
  if [ -z "$HOST_CERT_PATH" ] || [ -z "$HOST_KEY_PATH" ]; then
    log "NGINX_SSL_CERT_PATH or NGINX_SSL_KEY_PATH is empty in .env"; exit 1;
  fi
  if [ ! -f "$HOST_CERT_PATH" ] || [ ! -f "$HOST_KEY_PATH" ]; then
    log "SSL files not found. Check paths: cert=$HOST_CERT_PATH key=$HOST_KEY_PATH"; exit 1;
  fi
  if command -v openssl >/dev/null 2>&1; then
    CERT_FP=$(openssl x509 -in "$HOST_CERT_PATH" -pubkey -noout 2>/dev/null | openssl sha256 2>/dev/null || true)
    KEY_FP=$(openssl pkey -in "$HOST_KEY_PATH" -pubout 2>/dev/null | openssl sha256 2>/dev/null || true)
    if [ -n "$CERT_FP" ] && [ -n "$KEY_FP" ] && [ "$CERT_FP" != "$KEY_FP" ]; then
      log "SSL certificate and key DO NOT match (fingerprints differ). Fix cert/key pair and retry."; exit 1;
    fi
  fi
  $DOCKER_CMD --env-file "$ENV_FILE" -f "$NGINX_COMPOSE" up -d
  # 기동 직후 설정 검증(재시작 루프 진단 포함)
  if ! docker exec dandan-nginx sh -lc 'nginx -t 2>&1'; then
    log "nginx -t failed. Showing diagnostics..."
    docker logs --tail=200 dandan-nginx || true
    docker exec dandan-nginx ls -l /etc/nginx/nginx.conf /etc/nginx/conf.d /etc/nginx/conf.d/app.conf || true
    docker exec dandan-nginx ls -l /etc/ssl/certs/fullchain.pem /etc/ssl/private/privkey.pem || true
    exit 1
  fi
fi

# 9) 퍼블릭 헬스 확인
log "Public health: $PUBLIC_HEALTH_URL"
retry "curl -fsS \"$PUBLIC_HEALTH_URL\" >/dev/null" 20 5 || { log "Public health failed"; exit 1; }

# 10) 이전 색상 종료(프로젝트 충돌 방지를 위해 컨테이너 명시 제거)
if [ "$CURRENT" = "green" ]; then
  docker rm -f dandan-backend-green >/dev/null 2>&1 || true
else
  docker rm -f dandan-backend-blue >/dev/null 2>&1 || true
fi

printf "%s" "$NEXT" > "$STATE_FILE"
log "Deployment done. Active=$NEXT"

# 완료 직전 상태 재출력
log "Containers at the end (dandan-*)"
docker ps -a --format "table {{.Names}}\t{{.Status}}\t{{.Networks}}" | grep -E '^dandan-' || true

# 11) 이미지 정리
docker image prune -f >/dev/null 2>&1 || true

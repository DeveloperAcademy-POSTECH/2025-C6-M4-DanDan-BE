#!/usr/bin/env bash
set -euo pipefail

# 1) 경로/상수
DEPLOY_DIR="${DEPLOY_DIR:-$(pwd)}"          # 환경변수 우선, 없으면 현재 디렉터리
ENV_FILE="$DEPLOY_DIR/.env"
DOCKER_CMD="$(command -v docker) compose"
NETWORK_NAME="dandan-network"               # 네트워크명 교체
NGINX_COMPOSE="$DEPLOY_DIR/docker/nginx-compose.yml"
INFRA_COMPOSE="$DEPLOY_DIR/docker/infra-compose.yml"
BLUE_COMPOSE="$DEPLOY_DIR/docker/blue-compose.yml"
GREEN_COMPOSE="$DEPLOY_DIR/docker/green-compose.yml"
NGINX_CONF="$DEPLOY_DIR/docker/nginx/conf.d/app.conf"
STATE_FILE="$DEPLOY_DIR/current_env"
PUBLIC_HEALTH_URL="${PUBLIC_BASE_URL:-$(grep '^PUBLIC_BASE_URL=' "$ENV_FILE" | cut -d'=' -f2)}${API_PREFIX:-/api/v1}/health"
INTERNAL_HEALTH_PATH="${API_PREFIX:-/api/v1}/health/docker"

log() { echo "[$(date '+%F %T')] $*"; }
retry() { local n=0; local max=${2:-10}; local wait=${3:-5}; until eval "$1"; do n=$((n+1)); [ $n -ge $max ] && return 1; sleep $wait; done; }

[ -f "$ENV_FILE" ] || { echo ".env not found in $DEPLOY_DIR"; exit 1; }

# 2) 네트워크 보장
if ! docker network ls --format '{{.Name}}' | grep -q "^${NETWORK_NAME}$"; then
  log "Create network ${NETWORK_NAME}"; docker network create ${NETWORK_NAME}; fi

# 3) 인프라 기동 + 헬스
log "Starting infra"; $DOCKER_CMD --env-file "$ENV_FILE" -f "$INFRA_COMPOSE" up -d
retry "$DOCKER_CMD --env-file $ENV_FILE -f $INFRA_COMPOSE ps --format '{{.Status}}' | grep -q healthy" 20 6 || { log "Infra health failed"; exit 1; }

# 4) Nginx 기동 + 헬스
log "Starting nginx"; $DOCKER_CMD --env-file "$ENV_FILE" -f "$NGINX_COMPOSE" up -d
retry "docker exec dandan-nginx nginx -t >/dev/null 2>&1" 10 3 || { log "nginx -t failed"; exit 1; }

# 5) 현재 색상 → 다음 색상 결정
CURRENT="green"; [ -f "$STATE_FILE" ] && CURRENT="$(cat "$STATE_FILE")"; [ "$CURRENT" = "green" ] && NEXT="blue" || NEXT="green"
log "Current=$CURRENT, Next=$NEXT"

# 6) 신규 색상 빌드/기동
if [ "$NEXT" = "blue" ]; then
  $DOCKER_CMD -f "$BLUE_COMPOSE" build --no-cache
  $DOCKER_CMD --env-file "$ENV_FILE" -f "$BLUE_COMPOSE" up -d
  NEW_CTN="dandan-backend-blue"
else
  $DOCKER_CMD -f "$GREEN_COMPOSE" build --no-cache
  $DOCKER_CMD --env-file "$ENV_FILE" -f "$GREEN_COMPOSE" up -d
  NEW_CTN="dandan-backend-green"
fi

# 7) 내부 헬스 확인
log "Waiting new app health"
retry "docker exec $NEW_CTN wget -q -O - http://127.0.0.1:3000$INTERNAL_HEALTH_PATH >/dev/null 2>&1" 20 5 || { log "New app internal health failed"; exit 1; }

# 8) Nginx 업스트림 전환
log "Switch nginx upstream to $NEW_CTN"
sed -i -E "s|(server dandan-backend-)(blue|green)(:3000;)|(server $NEW_CTN:3000;)|" "$NGINX_CONF"

docker exec dandan-nginx nginx -t
retry "docker exec dandan-nginx nginx -s reload >/dev/null 2>&1" 5 2 || { log "nginx reload failed"; exit 1; }

# 9) 퍼블릭 헬스 확인
log "Public health: $PUBLIC_HEALTH_URL"
retry "curl -fsS \"$PUBLIC_HEALTH_URL\" >/dev/null" 20 5 || { log "Public health failed"; exit 1; }

# 10) 이전 색상 종료 + 상태 갱신
if [ "$CURRENT" = "green" ]; then $DOCKER_CMD -f "$GREEN_COMPOSE" down || true; else $DOCKER_CMD -f "$BLUE_COMPOSE" down || true; fi

echo "$NEXT" > "$STATE_FILE"
log "Deployment done. Active=$NEXT"

# 11) 이미지 정리
docker image prune -f >/dev/null 2>&1 || true

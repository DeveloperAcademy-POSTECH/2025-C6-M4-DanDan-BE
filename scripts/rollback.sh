#!/usr/bin/env bash
set -Eeuo pipefail

trap 'echo "[$(date "+%F %T")] ❌ Rollback failed at line $LINENO" >&2' ERR

# 공통 경로/상수
DEPLOY_DIR="${DEPLOY_DIR:-$(pwd)}"
ENV_FILE="$DEPLOY_DIR/.env"
NETWORK_NAME="dandan-network"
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

# docker compose 감지
if docker compose version >/dev/null 2>&1; then
  DOCKER_CMD="docker compose"
elif docker-compose --version >/dev/null 2>&1; then
  DOCKER_CMD="docker-compose"
else
  echo "docker compose / docker-compose is not available on this runner" >&2
  exit 1
fi

# 외부 네트워크 보장
if ! docker network ls --format '{{.Name}}' | grep -q "^${NETWORK_NAME}$"; then
  log "Create network ${NETWORK_NAME}"; docker network create ${NETWORK_NAME}; fi

# 인프라가 죽어 있다면 기동(옵션)
if ! docker ps --format '{{.Names}}' | grep -Eq '^dandan-(postgres|redis)$'; then
  log "Starting infra for rollback"
  $DOCKER_CMD --env-file "$ENV_FILE" -f "$INFRA_COMPOSE" up -d
fi

# 현재/대상 색상 계산
CURRENT="green"
if [ -f "$STATE_FILE" ]; then
  CURRENT="$(tr -d '\r\n' < "$STATE_FILE" | tr 'A-Z' 'a-z')"
fi
[ "$CURRENT" = "green" ] && TARGET="blue" || TARGET="green"
log "Rollback: Current=$CURRENT, Target=$TARGET"

# 대상 색상 기동 및 헬스 확인
if [ "$TARGET" = "blue" ]; then
  $DOCKER_CMD -f "$BLUE_COMPOSE" build --pull
  $DOCKER_CMD --env-file "$ENV_FILE" -f "$BLUE_COMPOSE" up -d
  TARGET_CTN="dandan-backend-blue"
else
  $DOCKER_CMD -f "$GREEN_COMPOSE" build --pull
  $DOCKER_CMD --env-file "$ENV_FILE" -f "$GREEN_COMPOSE" up -d
  TARGET_CTN="dandan-backend-green"
fi

log "Waiting target app health: $TARGET_CTN"
retry "docker exec $TARGET_CTN wget -q -O - http://127.0.0.1:3000$INTERNAL_HEALTH_PATH >/dev/null 2>&1" 20 5 || { log "Target app internal health failed"; exit 1; }

# Nginx 업스트림 전환
log "Switch nginx upstream to $TARGET_CTN"
sed -i -E "s@server dandan-backend-(blue|green):3000;@server $TARGET_CTN:3000;@" "$NGINX_CONF"

if docker ps --format '{{.Names}}' | grep -q '^dandan-nginx$'; then
  docker exec dandan-nginx nginx -t
  retry "docker exec dandan-nginx nginx -s reload >/dev/null 2>&1" 5 2 || { log "nginx reload failed"; exit 1; }
else
  log "Start nginx for rollback"
  $DOCKER_CMD --env-file "$ENV_FILE" -f "$NGINX_COMPOSE" up -d
  docker exec dandan-nginx nginx -t >/dev/null
fi

# 퍼블릭 헬스 확인
log "Public health: $PUBLIC_HEALTH_URL"
retry "curl -fsS \"$PUBLIC_HEALTH_URL\" >/dev/null" 20 5 || { log "Public health failed after rollback"; exit 1; }

# 이전(실패) 색상 종료 및 상태 갱신
if [ "$CURRENT" = "green" ]; then $DOCKER_CMD -f "$GREEN_COMPOSE" down || true; else $DOCKER_CMD -f "$BLUE_COMPOSE" down || true; fi
printf "%s" "$TARGET" > "$STATE_FILE"
log "Rollback completed. Active=$TARGET"

#!/usr/bin/env bash
set -euo pipefail
DEPLOY_DIR="${DEPLOY_DIR:-$(pwd)}"
DOCKER_CMD="$(command -v docker) compose"
ENV_FILE="$DEPLOY_DIR/.env"
BLUE_COMPOSE="$DEPLOY_DIR/docker/blue-compose.yml"
GREEN_COMPOSE="$DEPLOY_DIR/docker/green-compose.yml"
NGINX_CONF="$DEPLOY_DIR/docker/nginx/conf.d/app.conf"
STATE_FILE="$DEPLOY_DIR/current_env"
INTERNAL_HEALTH_PATH="${API_PREFIX:-/api/v1}/health/docker"

CURR="$(tr -d '\r\n' < "$STATE_FILE" 2>/dev/null || echo green)"; CURR="$(echo "$CURR" | tr 'A-Z' 'a-z')"; [ "$CURR" = green ] && PREV=blue || PREV=green
start_and_check() {
  local ctn; if [ "$1" = blue ]; then
    $DOCKER_CMD --env-file "$ENV_FILE" -f "$BLUE_COMPOSE" up -d; ctn="dandan-backend-blue";
  else
    $DOCKER_CMD --env-file "$ENV_FILE" -f "$GREEN_COMPOSE" up -d; ctn="dandan-backend-green";
  fi
  for i in {1..20}; do
    if docker exec "$ctn" wget -q -O - http://127.0.0.1:3000$INTERNAL_HEALTH_PATH >/dev/null 2>&1; then return 0; fi
    sleep 5
  done
  return 1
}

start_and_check "$PREV" || { echo "Prev color failed"; exit 1; }
sed -i -E "s|(server dandan-backend-)(blue|green)(:3000;)|(server dandan-backend-$PREV:3000;)|" "$NGINX_CONF"
docker exec dandan-nginx nginx -t && docker exec dandan-nginx nginx -s reload

echo "$PREV" > "$STATE_FILE"
[ "$CURR" = green ] && $DOCKER_CMD -f "$GREEN_COMPOSE" down || $DOCKER_CMD -f "$BLUE_COMPOSE" down || true
echo "Rolled back to $PREV"

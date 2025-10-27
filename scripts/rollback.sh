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

printf "%s" "$PREV" > "$STATE_FILE"
[ "$CURR" = green ] && $DOCKER_CMD -f "$GREEN_COMPOSE" down || $DOCKER_CMD -f "$BLUE_COMPOSE" down || true
echo "Rolled back to $PREV"

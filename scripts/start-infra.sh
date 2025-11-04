#!/usr/bin/env bash
###############################################################################
# Infrastructure Startup Script
#
# Description:
#   - Starts core infrastructure services (PostgreSQL, Redis, SeaweedFS)
#   - Waits for all services to become healthy
#   - Does NOT start application containers
#
# Usage:
#   ./scripts/start-infra.sh
#
# Requirements:
#   - Docker and docker-compose installed
#   - .env file with infrastructure configuration
#   - docker/infra-compose.yml file
#
###############################################################################

set -Eeuo pipefail

# Failure handler
trap 'echo "[$(date "+%F %T")] ❌ Infrastructure startup failed at line $LINENO" >&2' ERR

# ============================================================================
# Configuration
# ============================================================================

DEPLOY_DIR="${DEPLOY_DIR:-$(pwd)}"
ENV_FILE="$DEPLOY_DIR/.env"

# Docker command detection (prefer 'docker compose' over 'docker-compose')
if docker compose version >/dev/null 2>&1; then
  DOCKER_CMD="docker compose"
elif docker-compose --version >/dev/null 2>&1; then
  DOCKER_CMD="docker-compose"
else
  echo "❌ docker compose / docker-compose is not available" >&2
  exit 1
fi

NETWORK_NAME="dandan-network"
INFRA_COMPOSE="$DEPLOY_DIR/docker/infra-compose.yml"

# ============================================================================
# Helper Functions
# ============================================================================

log() {
  echo "[$(date '+%F %T')] $*"
}

# Retry function: retry <command> <max_attempts> <wait_seconds>
retry() {
  local n=0
  local max=${2:-10}
  local wait=${3:-5}

  until eval "$1"; do
    n=$((n+1))
    if [ $n -ge $max ]; then
      return 1
    fi
    sleep $wait
  done

  return 0
}

# ============================================================================
# Pre-flight Checks
# ============================================================================

# Check if .env file exists
if [ ! -f "$ENV_FILE" ]; then
  echo "❌ .env file not found at $ENV_FILE" >&2
  exit 1
fi

log "✅ Environment file found: $ENV_FILE"

# ============================================================================
# Network Setup
# ============================================================================

# Ensure Docker network exists
if ! docker network ls --format '{{.Name}}' | grep -q "^${NETWORK_NAME}$"; then
  log "Creating Docker network: ${NETWORK_NAME}"
  docker network create ${NETWORK_NAME}
else
  log "✅ Docker network already exists: ${NETWORK_NAME}"
fi

# ============================================================================
# Infrastructure Startup
# ============================================================================

# Check if SeaweedFS should be enabled
SEAWEED_PROFILE_ARGS=""
if grep -Eq '^SEAWEED_FS_ENABLE=(true|1)$' "$ENV_FILE" 2>/dev/null; then
  SEAWEED_PROFILE_ARGS="--profile seaweed"
  log "SeaweedFS is enabled in .env"
fi

log "🚀 Starting infrastructure services (PostgreSQL, Redis, SeaweedFS)..."

$DOCKER_CMD --env-file "$ENV_FILE" -f "$INFRA_COMPOSE" $SEAWEED_PROFILE_ARGS up -d

log "✅ Infrastructure services started"

# ============================================================================
# Health Checks
# ============================================================================

# Define required containers
required_ctns=(dandan-postgres dandan-redis)

# Add SeaweedFS to required containers if enabled
if grep -Eq '^SEAWEED_FS_ENABLE=(true|1)$' "$ENV_FILE" 2>/dev/null; then
  required_ctns+=(dandan-seaweedfs)
fi

# Wait for each container to become healthy
for c in "${required_ctns[@]}"; do
  log "⏳ Waiting for $c to become healthy..."

  if retry "docker inspect -f '{{.State.Health.Status}}' $c 2>/dev/null | grep -q '^healthy$'" 40 3; then
    log "✅ $c is healthy"
  else
    log "❌ $c health check failed" >&2
    log "Container status:" >&2
    docker ps -a --filter "name=$c" --format "table {{.Names}}\t{{.Status}}" || true
    log "Container logs (last 50 lines):" >&2
    docker logs --tail=50 "$c" 2>&1 || true
    exit 1
  fi
done

# ============================================================================
# Final Status
# ============================================================================

log "✅ All infrastructure services are running and healthy"
log ""
log "Infrastructure containers:"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep -E '^dandan-(postgres|redis|seaweedfs)' || echo "(no infrastructure containers found)"

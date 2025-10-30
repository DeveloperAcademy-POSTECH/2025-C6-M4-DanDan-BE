#!/usr/bin/env sh
set -eu

# 필수 환경변수 검증 (치환 실패 방지)
: "${STORAGE_ACCESS_KEY:?STORAGE_ACCESS_KEY is required}"
: "${STORAGE_SECRET_KEY:?STORAGE_SECRET_KEY is required}"

# 선택 환경변수: 기본 사용자명(app)으로 디폴트 세팅 후 치환에 사용
SEAWEED_IAM_USER="${SEAWEED_IAM_USER:-prod}"
export SEAWEED_IAM_USER

OUT=/etc/seaweedfs/s3.json
TPL=/etc/seaweedfs/s3.json.tpl

mkdir -p /etc/seaweedfs

# 지정 변수만 치환하여 안전성 확보
envsubst '${SEAWEED_IAM_USER},${STORAGE_ACCESS_KEY},${STORAGE_SECRET_KEY}' < "$TPL" > "$OUT"

# 치환 검증: 템플릿 토큰이 남아있으면 실패 (남은 ${...} 전부 체크)
if grep -q '\${[A-Za-z_]' "$OUT"; then
  echo "[ERROR] variables were not substituted properly" >&2
  cat "$OUT" >&2
  exit 1
fi

echo "[INFO] rendered s3.json at $OUT"

# seaweed 실행 (docker compose의 command 인수 전달)
exec weed "$@"

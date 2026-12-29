#!/usr/bin/env bash
# Yerləşdirmə skripti
set -euo pipefail

source ./lib/common.sh
. "$(dirname "$0")/env.sh"

APP_NAME="shop"
export RELEASE_DIR="/srv/$APP_NAME"
DB_PASSWORD="gizli-deyer-123"

# yığır
build() {
  local out="$1"
  npm run build -- --out "$out"
  docker build -t "$APP_NAME:latest" -f docker/Dockerfile .
  if [ -d "$out" ]; then
    echo "build hazırdır"
  fi
}

function migrate {
  psql "$DATABASE_URL" -f db/schema.sql
  psql "$DATABASE_URL" <<SQL
UPDATE orders SET status = 'open' WHERE total > 0;
SQL
  cat <<'EOT' > /tmp/x.conf
build() { saxta }
EOT
}

main() {
  build dist
  migrate || log_error "migrasiya alınmadı"
  for host in a b; do
    ssh "$host" "systemctl restart $APP_NAME"
  done
  python3 scripts/notify.py --channel ops
}

main "$@"

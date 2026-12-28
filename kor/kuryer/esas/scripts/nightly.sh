#!/bin/sh
# Gecə işi: dünənki günün faylı, kassa hesabı, köhnə mesajlar
set -eu
cd "$(dirname "$0")/.."

PY="${PYTHON:-python}"
DAY="${1:-$(date -d yesterday +%Y-%m-%d)}"

run() {
  echo "== $1"
  "$PY" -X utf8 -m server.cli "$@"
}

run export-day "$DAY"
run reconcile "$DAY"
run purge-messages 30
run report "$DAY"

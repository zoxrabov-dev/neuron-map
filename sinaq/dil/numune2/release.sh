#!/bin/sh
# Buraxılış
ROOT=$(cd "$(dirname "$0")/.." && pwd)
VERSION=${1:-dev}

die() { echo "$1" >&2; exit 1; }

check_tools() (
  for t in git tar; do
    command -v "$t" >/dev/null || die "yoxdur: $t"
  done
)

pack() {
  case "$1" in
    linux) tar -czf "build/app-$VERSION.tgz" dist/ ;;
    win) zip_win "$1" ;;
    *) die "platforma" ;;
  esac
}

zip_win () {
  node "$ROOT/tools/zip.js" --out build/app.zip && upload build/app.zip
}

upload() {
  curl -fsS -H "Authorization: Bearer $RELEASE_TOKEN" -F file=@"$1" https://up.example.test/files
}

trap 'rm -rf "$TMP"' EXIT
check_tools
pack linux | tee build/log.txt
test -f VERSION && pack win

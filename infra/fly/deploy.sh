#!/usr/bin/env bash
# Deploys the testnet beta to Fly.io from infra/fly/dist: the x86_64 Linux binaries
# zol-zcashd, zol-gateway and zol-house, and the built pages in dist/site (README.md
# says how to build them). Usage: infra/fly/deploy.sh [extra `fly deploy` flags]
#   STAGE_ONLY=1 infra/fly/deploy.sh    stage the bundle in infra/fly/.stage and stop
# Always one machine (--ha=false): two would run the same operator keys twice.
set -euo pipefail
cd "$(dirname "$0")"
for b in zol-zcashd zol-gateway zol-house; do [ -x "dist/$b" ] || { echo "missing dist/$b (see README.md)" >&2; exit 1; }; done
[ -f dist/site/index.html ] || { echo "missing dist/site (see README.md)" >&2; exit 1; }
rm -rf .stage && mkdir -p .stage/bin
cp dist/zol-zcashd dist/zol-gateway dist/zol-house .stage/bin/
cp ../testnet/zol-backup.sh .stage/bin/zol-backup
cp -R dist/site .stage/site
cp Dockerfile Caddyfile start.sh fly.toml .stage/
[ "${STAGE_ONLY:-0}" = 1 ] && { echo "staged in infra/fly/.stage"; exit 0; }
cd .stage && fly deploy --ha=false "$@"

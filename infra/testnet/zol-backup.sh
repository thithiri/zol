#!/bin/bash
# Encrypted backup of the testnet trial's secrets and state (age, to a recipient whose
# identity is NOT on this host). Installed as /usr/local/bin/zol-backup; daily by cron.
#   /var/backups/zol/zol-<UTC timestamp>.tar.age   (last 14 kept)
# Restore (on the machine holding the identity):
#   age -d -i age-identity.txt zol-....tar.age | tar -xz -C /   (plain `tar -x` before 2026-11-28)
#   then rename each op*/gateway.db.backup and house/house.db.backup (consistent SQLite copies).
set -euo pipefail
# RECIPIENT_FILE and OUT can be set for a host laid out differently (infra/fly keeps both
# on the volume: /home/zol/ops/backup-recipient.txt and /home/zol/ops/backups).
RECIPIENT_FILE=${RECIPIENT_FILE:-/etc/zol/backup-recipient.txt}
OUT=${OUT:-/var/backups/zol}
# How many backups to keep.
KEEP=${KEEP:-14}
mkdir -p "$OUT"; chmod 700 "$OUT"
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
# Consistent copies of the SQLite stores (WAL mode, written while running).
for db in /home/zol/ops/op*/gateway.db /home/zol/ops/house/house.db; do
  [ -f "$db" ] || continue
  mkdir -p "$work$(dirname "$db")"
  sqlite3 "$db" ".backup '$work$db.backup'"   # restore: rename to gateway.db
done
ts=$(date -u +%Y%m%dT%H%M%SZ)
# The host's own configs, where this host has them (a container has no systemd units).
extra=()
for f in etc/systemd/system/zol-house.service home/zol/zakura-testnet/zakura.toml etc/caddy/Caddyfile \
  etc/systemd/system/zol-zcashd@.service etc/systemd/system/zol-gateway@.service; do
  [ -e "/$f" ] && extra+=("$f")
done
tar -C / -cz \
  --exclude='home/zol/ops/op*/gateway.db' --exclude='home/zol/ops/op*/gateway.db-*' \
  --exclude='home/zol/ops/house/house.db' --exclude='home/zol/ops/house/house.db-*' \
  --exclude='home/zol/ops/backups' --exclude='home/zol/ops/lost+found' \
  home/zol/ops "${extra[@]}" \
  -C "$work" home \
  | age -r "$(cat $RECIPIENT_FILE)" > "$OUT/zol-$ts.tar.age"
chmod 600 "$OUT/zol-$ts.tar.age"
ls -1t "$OUT"/zol-*.tar.age | tail -n +$((KEEP + 1)) | xargs -r rm -f
echo "$OUT/zol-$ts.tar.age $(stat -c %s "$OUT/zol-$ts.tar.age") bytes"

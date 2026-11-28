#!/bin/bash
# Runs the whole testnet beta in one machine: zol-zcashd and zol-gateway for each of the
# three operators, the house, and Caddy. Each is restarted ten seconds after it exits
# (the droplet's systemd units did the same). Keys, configs and state live on the volume
# at /home/zol/ops, at the paths the configs already name.
set -uo pipefail
umask 0077
OPS=/home/zol/ops
as_zol() { setpriv --reuid=zol --regid=zol --init-groups --no-new-privs "$@"; }

# Never start on an empty volume: fresh keys would not be the vault's.
if [ ! -f "$OPS/op0/zcashd.toml" ]; then
  echo "the volume holds no operator state; waiting for the upload (infra/fly/README.md)"
  exec sleep infinity
fi
# A marker that this copy was moved elsewhere: the same keys must never run twice.
if [ -e "$OPS/MOVED" ]; then
  echo "$OPS/MOVED exists: this state was moved to another host; not starting"
  exec sleep infinity
fi
chown -R zol:zol "$OPS"
chmod 0700 "$OPS"

PIDS=()
stop() { trap - INT TERM; kill "${PIDS[@]}" 2>/dev/null; pkill -INT -u zol 2>/dev/null; wait; exit 0; }
trap stop INT TERM
keep() { ( trap 'kill $child 2>/dev/null; exit 0' INT TERM; while true; do "$@" & child=$!; wait $child; echo "$* exited ($?); restarting in 10 s"; sleep 10 & wait $!; done ) & PIDS+=($!); }
port_up() { for _ in $(seq 1 120); do curl -s -o /dev/null -m 2 "$1" && return 0; sleep 1; done; echo "$1 did not answer; going on"; }

keep as_zol /usr/bin/caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
# Each gateway needs its daemon, and the house needs operator 0's.
for i in 0 1 2; do keep as_zol /usr/local/bin/zol-zcashd --config "$OPS/op$i/zcashd.toml"; done
for i in 0 1 2; do port_up "http://127.0.0.1:1830$i/health"; done
for i in 0 1 2; do keep as_zol /usr/local/bin/zol-gateway serve --config "$OPS/op$i/serve.json"; done
port_up "http://127.0.0.1:8700/health"
[ -f "$OPS/house/house.json" ] && keep as_zol /usr/local/bin/zol-house --config "$OPS/house/house.json"

wait

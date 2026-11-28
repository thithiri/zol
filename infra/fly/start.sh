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
# After a stop of half an hour or more a gateway would halt at once: its stored tip is
# older than tip_stall_secs, and a halt stays until an operator clears it. A scanner that
# has caught up hands the gateway new blocks on its first pull, which resets that clock.
# So each gateway starts only when its daemon is at the tip.
at_tip() {
  local tip top
  tip=$(curl -s -m 5 "http://127.0.0.1:1830$1/health" | sed -n 's/.*"scanner_tip":\([0-9]*\).*/\1/p')
  top=$(curl -s -m 15 -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"getblockcount","params":[]}' "http://127.0.0.1:1830$1/" | sed -n 's/.*"result":\([0-9]*\).*/\1/p')
  [ -n "$tip" ] && [ -n "$top" ] && [ "$tip" -ge "$top" ]
}
for i in 0 1 2; do
  for _ in $(seq 1 360); do at_tip "$i" && break; sleep 5; done
  at_tip "$i" && echo "op$i scanner is at the tip" || echo "op$i scanner is still behind after 30 minutes; starting its gateway anyway"
done
for i in 0 1 2; do keep as_zol /usr/local/bin/zol-gateway serve --config "$OPS/op$i/serve.json"; done
port_up "http://127.0.0.1:8700/health"
[ -f "$OPS/house/house.json" ] && keep as_zol /usr/local/bin/zol-house --config "$OPS/house/house.json"

# Fly stops the machine about a minute after the last request (fly.toml), and only
# requests from outside count. Work that outlives the visitor would be cut off: the house
# finishing a table, the settlement and the Zcash payout after it. So for KEEP_AWAKE_SECS
# after start, and after the house last had a table open, the machine asks for its own
# page through Fly's proxy every 30 seconds.
if [ -n "${KEEP_AWAKE_URL:-}" ]; then
  (
    trap 'exit 0' INT TERM
    busy_until=$(( $(date +%s) + ${KEEP_AWAKE_SECS:-600} ))
    while true; do
      open=$(curl -s -m 5 http://127.0.0.1:8790/house/info | sed -n 's/.*"open_games":\([0-9]*\).*/\1/p')
      [ "${open:-0}" -gt 0 ] && busy_until=$(( $(date +%s) + ${KEEP_AWAKE_SECS:-600} ))
      [ "$(date +%s)" -lt "$busy_until" ] && curl -s -m 10 -o /dev/null "$KEEP_AWAKE_URL"
      sleep 30 & wait $!
    done
  ) & PIDS+=($!)
fi

wait

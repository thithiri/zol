# The testnet beta on Fly.io

`zol.cash` runs here since 2026-11-28, moved from the DigitalOcean droplet described in
[infra/testnet](../testnet/README.md). There is no Zcash node any more: each `zol-zcashd`
reads the chain from the public lightwalletd server `grpcs://testnet.zec.rocks:443`.

| Part | Where |
| --- | --- |
| Three operators (`zol-zcashd` + `zol-gateway` each), the house, Caddy, the pages | Fly app `zol-cash`: one shared-cpu-2x machine with 2 GB in `sin` |
| Keys, configs, gateway stores, scanner state | The 3 GB volume `zol_ops`, mounted at `/home/zol/ops`, the path every config names |
| Health alert (every 5 minutes) and backup (daily) | GitHub Actions: [status.yml](../../.github/workflows/status.yml), [backup.yml](../../.github/workflows/backup.yml) |

**Always one machine.** The operator keys and stores are files on one volume. Deploy with
`--ha=false` (`deploy.sh` does) and never `fly scale count` above 1. Never run the same
state in two places: both copies would hold the same signing shares.

**It never sleeps.** The scanners follow every block and the gateways credit deposits and
pay out, so `auto_stop_machines` is off.

Inside the machine, [`start.sh`](start.sh) starts the three daemons, then the three
gateways, then the house, and restarts any that exits. Caddy listens on `:8080` with the
droplet's routes: `/op{0,1,2}/*` to the gateways, `/peer/*` refused, `/solana` and
`/house/*` to the house, and the pages. On an empty volume `start.sh` only waits; it
never creates keys.

## What changed from the droplet

- **`[node] url`** in each `op*/zcashd.toml` is `grpcs://testnet.zec.rocks:443`. The tip
  is asked for at most once per block time (25 s; `ZOL_BLOCK_SECS`), and each block is
  fetched once. `ZOL_LWD_LOG=1` logs every request.
- **The house's `zcashNode`** is `http://127.0.0.1:18300/`: `zol-zcashd` answers the two
  node calls the house makes (`POST /`).
- **All three operators read one server.** They still decide from their own scans, but a
  disagreement between them can no longer show that one node is on a different chain.
  That is accepted for the demo.
- **Mining and raw blocks** are not available from lightwalletd: regtest and the dev mode
  still need a Zakura node ([infra/zakura](../zakura)).
- The originals are beside the edited files as `zcashd.toml.bak-node` and
  `house.json.bak-node`.

To check a lightwalletd server against a node, block by block:

```bash
cd crates/zol-zcash && cargo run --release --example lwd_check -- grpcs://testnet.zec.rocks:443 http://127.0.0.1:18232/
```

## Deploy

`deploy.sh` ships what is in `infra/fly/dist` (not in git):

| File | How to build it |
| --- | --- |
| `dist/zol-zcashd` | `(cd crates/zol-zcash && cargo zigbuild --release --target x86_64-unknown-linux-gnu.2.39 --bin zol-zcashd)` |
| `dist/zol-gateway` | `cargo zigbuild --release --target x86_64-unknown-linux-gnu.2.39 -p zol-gateway --bin zol-gateway` |
| `dist/zol-house` | `(cd web && bun build --compile --target=bun-linux-x64 house/server.ts --outfile dist-house/zol-house)` |
| `dist/site/` | the built pages (`web/dist`, as copied to `/var/www/zol` on the droplet) |

On 2026-11-28 `zol-gateway`, `zol-house` and the pages were the droplet's own files, and
only `zol-zcashd` was rebuilt.

```bash
infra/fly/deploy.sh
```

Every service restarts for a few seconds.

## Operating

| Task | Command |
| --- | --- |
| Logs | `fly logs --app zol-cash` |
| A shell | `fly ssh console --app zol-cash` |
| A daemon's scanner | `curl -s localhost:18300/health` (18301, 18302) in the shell |
| A gateway | `curl -s https://zol.cash/op0/health` |
| A backup now | `RECIPIENT_FILE=/home/zol/ops/backup-recipient.txt OUT=/home/zol/ops/backups KEEP=5 zol-backup` in the shell |

**The scheduled jobs** run from GitHub, on the default branch only:

- `status` checks the page, the three gateways, the house and that `/peer` is closed. A
  failed run mails the repository's watchers. With the secret `NTFY_TOPIC` set, it also
  sends a phone alert when the state changes.
- `backup` needs the secret `FLY_API_TOKEN` (`fly tokens create deploy --app zol-cash`).
  The backups stay on the volume; copy one off the machine with
  `fly ssh sftp get /home/zol/ops/backups/<file> --app zol-cash`. Fly also snapshots the
  volume daily.

## Moving the state again

Stop the machine, copy `/home/zol/ops` with a checksum, start the new host, and only
then create `/home/zol/ops/MOVED` on the old volume: `start.sh` refuses to start while
that file exists.

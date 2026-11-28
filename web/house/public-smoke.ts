// One full game against the house using only the public site: no tunnel to an operator.
// A fresh player takes the faucet's 0.01 TAZ (POST /house/fund, paid from op0's funding
// wallet), waits for the credit, plays the house, flips in the rollup and follows the
// timeline to the Zcash payout. The payout address is the funding wallet and auto-exit is
// on, so the TAZ goes back to it. Uses one of the house's daily grants and this address's
// one per day (FUND_VIA_FLY=zol-cash asks from inside the Fly machine instead). Run from web/:
//   npx vite-node house/public-smoke.ts
import { Buffer } from "buffer";
(globalThis as any).Buffer ??= Buffer;
import { execFileSync } from "node:child_process";
import { Connection, PublicKey, Transaction } from "@solana/web3.js";
import { Coinflip, decodeBalance, sendTx } from "../src/chain";
import { prepareDeposit } from "../src/deposit";
import { Gateway } from "../src/gateway";
import { hex, sessionFromSeed } from "../src/session";

const APP = "7G2o74qyLh477EuWUFdgumeB13kTCK1cuHgKoRqM1yUo";
const HOST = process.env.HOST ?? "https://zol.cash";
const base = new Connection(`${HOST}/solana`, "confirmed");
const er = new Connection("https://devnet-as.magicblock.app", "confirmed");
const QUEUE = new PublicKey("5hBR571xnXppuCPveTrctfTU7tJLSN94nq7kv7FRK5Tc");
const cf = new Coinflip({ ledger: new PublicKey("3qh6GRqjmVSeVctB6R7oYYsdG68oFyRDwnXGvKamib3Y"), app: new PublicKey(APP) });
const out = (o: object) => console.log(JSON.stringify({ t: new Date().toISOString().slice(11, 19), ...o }));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function http(url: string, body?: unknown) {
  const r = await fetch(url, body === undefined ? {} : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${url}: ${r.status} ${t}`);
  return JSON.parse(t);
}
async function until<T>(what: string, secs: number, f: () => Promise<T | null | undefined | false>, every = 5_000): Promise<T> {
  const t0 = Date.now();
  for (;;) {
    const v = await f().catch((e) => { if (e?.fatal) throw e; return null; });
    if (v) return v as T;
    if (Date.now() - t0 > secs * 1000) throw new Error(`timeout: ${what}`);
    await sleep(every);
  }
}

const p = sessionFromSeed(crypto.getRandomValues(new Uint8Array(32)));
const me = p.keypair.publicKey;
const app = await new Gateway(`${HOST}/op0`).app(APP);
const info = await http(`${HOST}/house/info`);
out({ step: "player", session: me.toBase58(), early_depth: app.early_depth, bankroll: info.bankroll, left_today: info.fund_me?.left_today });

// 1. The faucet deposit, with auto-exit to the funding wallet's own address.
const d = await prepareDeposit((app.operators ?? [`${HOST}/op0`]).map((u: string) => new Gateway(u)), APP, p, info.fund_me.address, 1_000_000n, true);
const memo = Buffer.from(new URL(d.link.replace("zcash:", "zcash://x/")).searchParams.get("memo")!, "base64url").toString("utf8");
const t0 = Date.now();
// The faucet gives one grant per address per day. FUND_VIA_FLY=<app> asks the house from
// inside its own Fly machine instead, which counts against the host's own address.
const grant = { session: hex(p.publicKey), memo };
const sent = process.env.FUND_VIA_FLY
  ? JSON.parse(execFileSync("fly", ["ssh", "console", "--app", process.env.FUND_VIA_FLY, "-C",
      `sh -c 'echo ${Buffer.from(JSON.stringify(grant)).toString("base64")} | base64 -d | curl -s -X POST -H content-type:application/json --data-binary @- http://127.0.0.1:8790/house/fund'`],
      { encoding: "utf8" }).split("\n").filter((l) => l.startsWith("{")).pop()!)
  : await http(`${HOST}/house/fund`, grant);
if (!sent.txid) throw new Error(`the house did not send the deposit: ${JSON.stringify(sent)}`);
out({ step: "house sent the deposit", txid: sent.txid });
const gw = new Gateway(`${HOST}/op0`);
let seen = false;
const bal = await until("credited", 1800, async () => {
  const ds = await gw.deposits(APP, hex(p.publicKey)).catch(() => []);
  if (ds.length && !seen) { seen = true; out({ step: "deposit seen by op0", seconds: Math.round((Date.now() - t0) / 1000), confirmations: ds[0].confirmations }); }
  const b = await base.getAccountInfo(cf.pdas.balance(me));
  return b && decodeBalance(b.data).amount > 0n ? decodeBalance(b.data) : null;
}, 5_000);
out({ step: "credited", seconds: Math.round((Date.now() - t0) / 1000), balance: String(bal.amount), auto_exit: bal.autoExit });

// 2. Play: the house builds create+join, the player signs, the house co-signs and sends.
await until("house can play", 900, async () => (await http(`${HOST}/house/info`)).can_play, 15_000);
const play = await http(`${HOST}/house/play`, { session: me.toBase58() });
const tx = Transaction.from(Buffer.from(play.tx, "base64"));
tx.partialSign(p.keypair);
const joined = await http(`${HOST}/house/join`, { game: play.game, tx: Buffer.from(tx.serialize({ requireAllSignatures: false, verifySignatures: false })).toString("base64") });
out({ step: "joined", game: play.game, state: joined.state });

// 3. Flip once the table is in the rollup, then follow the house's timeline.
let shown = 0;
let flipped = false;
const final = await until("game paid on Zcash", 3600, async () => {
  const g = await http(`${HOST}/house/game/${play.game}`);
  for (const e of g.events.slice(shown)) out({ step: `house: ${e.step}`, chain: e.chain, sig: e.sig?.slice(0, 20) });
  shown = g.events.length;
  if (g.state === "in_rollup" && !flipped) {
    flipped = true;
    const sig = await sendTx(er, [cf.flip(me, Uint8Array.from(Buffer.from(play.game, "hex")), QUEUE, crypto.getRandomValues(new Uint8Array(32)))], p.keypair);
    out({ step: "player flipped", sig: sig.slice(0, 20) });
  }
  if (["failed", "expired"].includes(g.state)) throw Object.assign(new Error(g.error ?? g.state), { fatal: true });
  return ["paid", "final", "done"].includes(g.state) ? g : null;
}, 3_000);
out({ step: "result", state: final.state, player_won: final.playerWon, settlement: final.settlement, zcash: final.zcash, minutes: ((Date.now() - t0) / 60000).toFixed(1) });

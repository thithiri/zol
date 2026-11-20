import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { Card, Coin, Icon, Logo, Mono, Scene, Tile, useIn, useRamp, Words } from "../components/kit";
import { beats, C, F } from "../theme";

type P = { duration: number };

const Row: React.FC<{ k: string; v: string; color: string; at: number }> = ({ k, v, color, at }) => {
  const p = useIn(at, 18);
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "16px 0", borderBottom: `1px solid ${C.line}`, opacity: p, transform: `translateY(${(1 - p) * 14}px)` }}>
      <span style={{ fontFamily: F.text, fontSize: 24, color: C.haze }}>{k}</span>
      <span style={{ fontFamily: F.mono, fontSize: 24, color }}>{v}</span>
    </div>
  );
};

/** 10. The payoff, on the breakdown: what each chain sees, and the link between them that isn't there. */
export const Privacy: React.FC<P> = ({ duration }) => {
  const fray = useRamp(beats(4), beats(10), Easing.inOut(Easing.quad));
  const lineIn = useRamp(beats(2), beats(3.5));
  const dashes = 12;
  return (
    <Scene duration={duration} fadeIn={8}>
      <div style={{ position: "absolute", left: 150, top: 200, width: 640 }}>
        <Card glow={C.flare} style={{ padding: "30px 40px" }}>
          <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: 36, color: C.flare, marginBottom: 10 }}>What Solana sees</div>
          <Row k="session key" v="7Kq2…9fXa" color={C.flare} at={beats(0.5)} />
          <Row k="amount" v="0.01994 TAZ" color={C.flare} at={beats(1)} />
          <Row k="paid to" v="a commitment" color={C.flare} at={beats(1.5)} />
        </Card>
      </div>
      <div style={{ position: "absolute", left: 1130, top: 200, width: 640 }}>
        <Card glow={C.shield} style={{ padding: "30px 40px" }}>
          <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: 36, color: C.shield, marginBottom: 10 }}>What Zcash sees</div>
          <Row k="transaction" v="shielded" color={C.shield} at={beats(0.5)} />
          <Row k="from · to" v="hidden" color={C.shield} at={beats(1)} />
          <Row k="amount" v="hidden" color={C.shield} at={beats(1.5)} />
        </Card>
      </div>
      {/* The would-be link: dashes that drift apart and fall away */}
      {Array.from({ length: dashes }, (_, i) => {
        const t = i / (dashes - 1);
        const x = 800 + t * 320;
        const seed = Math.sin(i * 12.9898) * 43758.5453;
        const r = seed - Math.floor(seed);
        const dy = fray * (60 + 160 * r);
        const dx = fray * (r - 0.5) * 60;
        const rot = fray * (r - 0.5) * 120;
        return (
          <div key={i} style={{ position: "absolute", left: x + dx, top: 360 + dy, width: 18, height: 4, borderRadius: 2, background: C.haze, opacity: lineIn * (1 - fray * 0.95), transform: `rotate(${rot}deg)` }} />
        );
      })}
      <div style={{ position: "absolute", left: 930, top: 300, width: 60, textAlign: "center", fontFamily: F.display, fontSize: 48, color: C.haze, opacity: lineIn * (1 - fray) }}>?</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 690, display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
        <Words text={["Nothing public", ["links the two.", C.shield]]} at={beats(6)} size={82} stagger={5} />
        <Mono at={beats(10)} size={22}>Only the operators see which key pays which address.</Mono>
      </div>
    </Scene>
  );
};

/** 11. Minutes later the operators co-sign and it lands back on Zcash, shielded. */
export const Paid: React.FC<P> = ({ duration }) => {
  const frame = useCurrentFrame();
  const drop = useRamp(beats(3.5), beats(5), Easing.in(Easing.quad));
  const landed = frame >= beats(5);
  const steps: [string, number][] = [
    ["withdrawal settled on Solana", beats(0.5)],
    ["operators co-sign the payout", beats(1.5)],
    ["paid on Zcash", beats(3)],
  ];
  return (
    <Scene duration={duration}>
      <div style={{ position: "absolute", left: 150, top: 290, width: 820 }}>
        <Card style={{ padding: "26px 40px" }}>
          {steps.map(([s, at], i) => {
            const p = useIn(at, 18);
            const last = i === steps.length - 1;
            return (
              <div key={s} style={{ display: "flex", alignItems: "center", gap: 20, padding: "18px 0", opacity: p, transform: `translateX(${(1 - p) * -30}px)` }}>
                <div style={{ width: 40, height: 40, borderRadius: 20, background: last ? C.mint : C.edge, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Icon name="check" size={26} color={last ? C.ink : C.mist} width={2.6} />
                </div>
                <span style={{ fontFamily: F.text, fontWeight: last ? 600 : 400, fontSize: 30, color: last ? C.mint : C.mist }}>{s}</span>
              </div>
            );
          })}
        </Card>
      </div>
      {/* The coin drops into the player's own shielded wallet */}
      <div style={{ position: "absolute", left: 1400, top: 500, transform: "translate(-50%, -50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <div style={{ position: "relative", width: 220, height: 220 }}>
          <div style={{ position: "absolute", left: 50, top: -260 + drop * 300, opacity: landed ? 0 : drop > 0 ? 1 : 0 }}>
            <Coin size={120} />
          </div>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", filter: landed ? `drop-shadow(0 0 30px ${C.shield})` : "none" }}>
            <Icon name="wallet" size={200} color={C.shield} width={1.4} />
          </div>
        </div>
        <Mono at={beats(1)} caps size={20}>your Zcash wallet</Mono>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 820, display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
        <Words text={["Back on Zcash,", ["shielded.", C.shield]]} at={beats(4.5)} size={64} />
        <Mono at={beats(6)} size={22}>≈ 1–2 min on testnet · measured 1.3 min</Mono>
      </div>
    </Scene>
  );
};

/** 90 s cut: what the ledger enforces, and what is still trusted. */
export const Guarantees: React.FC<P> = ({ duration }) => {
  const lines: [string, number][] = [
    ["No wrapped tokens.", beats(1)],
    ["No value created.", beats(3)],
    ["Payouts only to your address.", beats(5)],
  ];
  return (
    <Scene duration={duration}>
      <div style={{ position: "absolute", left: 260, top: 210 }}>
        <Mono at={0} caps size={24}>What the ledger enforces</Mono>
        <div style={{ height: 40 }} />
        {lines.map(([s, at]) => {
          const p = useIn(at, 15);
          return (
            <div key={s} style={{ display: "flex", alignItems: "center", gap: 30, marginBottom: 34 }}>
              <div style={{ transform: `scale(${p})` }}><Icon name="check" size={64} color={C.shield} width={2.6} /></div>
              <Words text={s} at={at} size={72} align="left" />
            </div>
          );
        })}
        <div style={{ height: 24 }} />
        <Words text={["Today:", "three operators.", ["Independent operators next.", C.haze]]} at={beats(9)} size={40} weight={500} font={F.text} align="left" color={C.haze} />
      </div>
    </Scene>
  );
};

/** 90 s cut: the sealed-bid auction. */
export const Auction: React.FC<P> = ({ duration }) => {
  const reveal = useRamp(beats(6), beats(7));
  const bids = ["0.020", "0.035", "0.028"];
  const best = 1;
  return (
    <Scene duration={duration}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 160, display: "flex", justifyContent: "center" }}>
        <Mono at={0} caps size={24}>Sealed-bid auction</Mono>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 260, display: "flex", justifyContent: "center", gap: 60 }}>
        {bids.map((b, i) => {
          const p = useIn(beats(1 + i), 13);
          const win = reveal > 0.5 && i === best;
          return (
            <div key={i} style={{ opacity: p, transform: `translateY(${(1 - p) * -120}px) rotate(${(1 - p) * (i - 1) * 8}deg)` }}>
              <Card glow={win ? C.mint : C.shield} style={{ width: 300, height: 330, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20 }}>
                {reveal < 0.5 ? (
                  <Icon name="envelope" size={130} color={C.shield} width={1.4} />
                ) : (
                  <div style={{ fontFamily: F.display, fontWeight: 700, fontSize: 76, color: win ? C.mint : C.mist }}>{b}</div>
                )}
                <div style={{ fontFamily: F.mono, fontSize: 22, color: win ? C.mint : C.haze }}>{reveal < 0.5 ? "sealed bid" : win ? "highest: wins" : "TAZ"}</div>
              </Card>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 750 }}>
        <Words text={[["Hidden bids.", C.shield], "No trusted hardware."]} at={beats(3)} size={66} />
      </div>
    </Scene>
  );
};

// Real code from programs/zol-coinflip (doc comments and bodies left out).
const CODE: [string, string][][] = [
  [["#[program]", C.haze]],
  [["pub mod ", C.shield], ["zol_coinflip", C.mist], [" {", C.haze]],
  [["    pub fn ", C.shield], ["join_rounds", C.mist], ["(ctx: ", C.haze], ["Context<Join>", C.mint], [", rounds: u16)", C.haze]],
  [["    pub fn ", C.shield], ["start", C.mist], ["(ctx: ", C.haze], ["Context<Start>", C.mint], [", session_secs: i64)", C.haze]],
  [["    pub fn ", C.shield], ["flip", C.mist], ["(ctx: ", C.haze], ["Context<Flip>", C.mint], [", caller_seed: [u8; 32])", C.haze]],
  [["}", C.haze]],
];

/** 12. For developers: a ZOL app is a Solana program; three are live. */
export const Developers: React.FC<P> = ({ duration }) => {
  const frame = useCurrentFrame();
  const total = CODE.reduce((n, l) => n + l.reduce((m, [s]) => m + s.length, 0), 0);
  const typed = Math.floor(interpolate(frame, [beats(1), beats(8)], [0, total], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  let left = typed;
  const apps: [Parameters<typeof Tile>[0]["icon"], string][] = [["coin", "Coin flip"], ["chart", "ZEC Up/Down"], ["gavel", "Sealed-bid auction"]];
  return (
    <Scene duration={duration}>
      <div style={{ position: "absolute", left: 150, top: 130, width: 1600, height: 100 }}>
        <Words text={["A ZOL app is", ["a Solana program.", C.shield]]} at={beats(0.5)} out={beats(9)} size={64} align="left" />
      </div>
      <div style={{ position: "absolute", left: 150, top: 130, width: 1600 }}>
        <Words text={["You write", ["the rules.", C.mint]]} at={beats(10)} size={64} align="left" />
      </div>
      <div style={{ position: "absolute", left: 150, top: 290 }}>
        <Card style={{ width: 1020, padding: "34px 40px", fontFamily: F.mono, fontSize: 25, lineHeight: 1.75, whiteSpace: "pre" }}>
          {CODE.map((line, i) => (
            <div key={i} style={{ minHeight: 44 }}>
              {line.map(([s, c], j) => {
                const show = s.slice(0, Math.max(0, left));
                left -= s.length;
                return <span key={j} style={{ color: c }}>{show}</span>;
              })}
            </div>
          ))}
          <div style={{ fontFamily: F.text, fontSize: 20, color: C.haze, marginTop: 8 }}>programs/zol-coinflip · ZOL handles deposits, balances and payouts</div>
        </Card>
      </div>
      <div style={{ position: "absolute", left: 1290, top: 290, display: "flex", flexDirection: "column", gap: 24 }}>
        {apps.map(([icon, label], i) => {
          const p = useIn(beats(9 + i), 14);
          return (
            <div key={label} style={{ opacity: p, transform: `perspective(800px) rotateX(${(1 - p) * 80}deg)` }}>
              <Card style={{ width: 480, height: 128, display: "flex", alignItems: "center", gap: 28, padding: "0 34px" }}>
                <Icon name={icon} size={56} color={C.shield} />
                <span style={{ fontFamily: F.display, fontWeight: 600, fontSize: 34, color: C.mist }}>{label}</span>
              </Card>
            </div>
          );
        })}
      </div>
    </Scene>
  );
};

/** 13. The close: logo, live on testnet, zol.cash; the last hit lands at `hitAt`, then it rings out. */
export const End: React.FC<P & { hitAt: number }> = ({ duration, hitAt }) => {
  const frame = useCurrentFrame();
  const logo = useIn(0, 15);
  const pill = useIn(beats(2), 16);
  const url = "zol.cash";
  const typed = Math.floor(interpolate(frame, [beats(3), beats(5)], [0, url.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const hit = frame >= hitAt ? Math.exp(-(frame - hitAt) / 6) : 0;
  const fade = interpolate(frame, [duration - 14, duration], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: Math.min(fade, interpolate(frame, [0, 4], [0, 1], { extrapolateRight: "clamp" })) }}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 44 }}>
        <div style={{ opacity: logo, transform: `scale(${(0.9 + 0.1 * logo) * (1 + 0.05 * hit)})`, filter: `drop-shadow(0 0 ${30 + 60 * hit}px ${C.shield}88)` }}>
          <Logo width={280} stacked />
        </div>
        <div style={{ opacity: pill, transform: `translateY(${(1 - pill) * 16}px)`, display: "flex", alignItems: "center", gap: 14, padding: "12px 26px", borderRadius: 30, border: `1.5px solid ${C.mint}`, fontFamily: F.text, fontWeight: 600, fontSize: 26, color: C.mint }}>
          <div style={{ width: 12, height: 12, borderRadius: 6, background: C.mint }} />
          Live on testnet
        </div>
        <div style={{ fontFamily: F.display, fontWeight: 700, fontSize: 110, color: C.mist, height: 130, letterSpacing: "0.01em" }}>
          {url.slice(0, typed)}
          <span style={{ color: C.shield, opacity: typed < url.length || Math.floor(frame / 15) % 2 === 0 ? 1 : 0 }}>_</span>
        </div>
        <div style={{ fontFamily: F.text, fontSize: 30, color: C.haze, opacity: useRamp(beats(6), beats(7)) }}>
          Build anything with Zcash privacy on Solana.
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: C.shield, opacity: 0.35 * hit, mixBlendMode: "screen" }} />
    </AbsoluteFill>
  );
};

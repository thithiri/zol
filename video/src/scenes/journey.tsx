import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { Browser, Button, Card, Coin, Icon, Mark, Mono, Scene, Tap, useIn, useRamp, Vault, Words } from "../components/kit";
import { beats, C, F } from "../theme";

type P = { duration: number };

/** Slides a card in from one side on a spring. */
const SlideIn: React.FC<{ at: number; from?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, from = -120, children, style }) => {
  const p = useIn(at, 17);
  return <div style={{ position: "absolute", opacity: p, transform: `translateX(${(1 - p) * from}px)`, ...style }}>{children}</div>;
};

const Para: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ fontFamily: F.text, fontSize: 21, lineHeight: 1.5, color: C.haze, ...style }}>{children}</div>
);

/** 5. A new player starts with a passkey: Touch ID, no seed phrase, no SOL. */
export const Passkey: React.FC<P> = ({ duration }) => {
  const frame = useCurrentFrame();
  const press = interpolate(frame, [beats(4), beats(4.6)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const sheet = useIn(beats(5), 18);
  const ok = useRamp(beats(7.2), beats(7.8));
  return (
    <Scene duration={duration}>
      <SlideIn at={0} style={{ left: 150, top: 200 }}>
        <Browser url="zol.cash/play.html" width={960} height={660} clip="passkey">
          <div style={{ padding: "56px 64px", display: "flex", flexDirection: "column", gap: 26 }}>
            <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: 52, color: C.mist }}>Play on testnet</div>
            <Para>A passkey (Face ID, Touch ID, your password manager) holds your player key on every device it syncs to: nothing to write down.</Para>
            <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 10, width: 470 }}>
              <Button primary pressed={press}>Start with a passkey</Button>
              <Button>Start with a fresh session key</Button>
              <Button>Start with a demo session key</Button>
            </div>
          </div>
          <Tap x={64 + 235} y={56 + 52 + 26 + 64 + 26 + 10 + 32 + 30} at={beats(4)} />
          {/* The system passkey sheet */}
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 300, transform: `translateY(${(1 - sheet) * 320}px)`, background: C.raised, borderTop: `1.5px solid ${C.edge}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 36 }}>
            <div style={{ width: 130, height: 130, borderRadius: 65, border: `3px solid ${ok > 0.5 ? C.mint : C.edge}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {ok > 0.5 ? <Icon name="check" size={70} color={C.mint} width={2.4} /> : <Icon name="finger" size={78} color={C.shield} />}
            </div>
            <div>
              <div style={{ fontFamily: F.text, fontWeight: 600, fontSize: 30, color: C.mist }}>Sign in with your passkey</div>
              <Para>{ok > 0.5 ? "Done" : "Touch ID"}</Para>
            </div>
          </div>
        </Browser>
      </SlideIn>
      <div style={{ position: "absolute", left: 1210, top: 380, width: 620 }}>
        <Words text="Start with a passkey." at={beats(1)} size={66} align="left" />
        <div style={{ height: 40 }} />
        <Words text={[["No seed.", C.shield], ["No SOL.", C.shield]]} at={beats(6)} size={66} align="left" />
      </div>
    </Scene>
  );
};

/** 6. The faucet sends a real shielded deposit into the vault. */
export const Deposit: React.FC<P> = ({ duration }) => {
  const frame = useCurrentFrame();
  const press = interpolate(frame, [beats(2), beats(2.6)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fly = useRamp(beats(3), beats(7), Easing.inOut(Easing.cubic));
  const start = { x: 150 + 64 + 200, y: 250 + 52 + 340 };
  const end = { x: 1470, y: 470 };
  const x = start.x + (end.x - start.x) * fly;
  const y = start.y + (end.y - start.y) * fly - Math.sin(fly * Math.PI) * 220;
  const landed = frame >= beats(7);
  const pulse = landed ? Math.exp(-(frame - beats(7)) / 8) : 0;
  const trail = [0.04, 0.08, 0.12, 0.16].map((d) => Math.max(0, fly - d));
  return (
    <Scene duration={duration}>
      <SlideIn at={0} style={{ left: 150, top: 250 }}>
        <Browser url="zol.cash/play.html" width={820} height={560} clip="faucet">
          <div style={{ padding: "50px 64px", display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: 44, color: C.mist }}>New here? Get 0.01 TAZ free</div>
            <Para>No Zcash wallet? Use the house's address. For demo play: your withdrawals then go back to the house.</Para>
            <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: F.text, fontSize: 22, color: C.mist }}>
              <div style={{ width: 28, height: 28, borderRadius: 6, background: C.shield, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icon name="check" size={22} color={C.ink} width={3} />
              </div>
              Use the house's address
            </div>
            <div><Button primary pressed={press}>Get 0.01 TAZ free</Button></div>
          </div>
          <Tap x={64 + 150} y={50 + 340 - 52} at={beats(2)} />
        </Browser>
      </SlideIn>
      <div style={{ position: "absolute", left: end.x - 170, top: end.y - 170, opacity: useIn(beats(1)) }}>
        <Vault size={340} pulse={pulse} />
      </div>
      <div style={{ position: "absolute", left: end.x - 200, width: 400, top: end.y + 190, textAlign: "center" }}>
        <Mono at={beats(1.5)} caps size={22}>ZOL vault · on Zcash</Mono>
      </div>
      {fly > 0 && !landed && (
        <>
          {trail.map((t, i) => (
            <div key={i} style={{ position: "absolute", left: start.x + (end.x - start.x) * t - 14, top: start.y + (end.y - start.y) * t - Math.sin(t * Math.PI) * 220 - 14, width: 28, height: 28, borderRadius: 14, background: C.shield, opacity: 0.12 * (4 - i) }} />
          ))}
          <div style={{ position: "absolute", left: x - 90, top: y - 34, width: 180, height: 68, borderRadius: 34, background: C.shield, boxShadow: `0 0 40px ${C.shield}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.mono, fontWeight: 500, fontSize: 26, color: C.ink, transform: `scale(${1 - 0.4 * fly})` }}>
            0.01 TAZ
          </div>
        </>
      )}
      <div style={{ position: "absolute", left: 0, right: 0, top: 880 }}>
        <Words text={[["Shielded", C.shield], "deposit."]} at={beats(6)} size={70} />
      </div>
    </Scene>
  );
};

/** 7. One Zcash block later the operators credit it on Solana, less the 0.3% fee. */
export const Credited: React.FC<P> = ({ duration }) => {
  const frame = useCurrentFrame();
  const count = useRamp(beats(1.5), beats(3.5), Easing.out(Easing.cubic));
  const done = frame >= beats(3.5);
  const strip = frame * 3;
  return (
    <Scene duration={duration}>
      {/* Zcash blocks passing, one marked */}
      <div style={{ position: "absolute", top: 170, left: 0, right: 0, height: 60, overflow: "hidden" }}>
        {Array.from({ length: 16 }, (_, i) => {
          const x = 1920 - ((strip + i * 160) % 2560);
          const mine = i === 6;
          return (
            <div key={i} style={{ position: "absolute", left: x, top: 6, width: 120, height: 48, borderRadius: 8, border: `1.5px solid ${mine ? C.shield : C.line}`, background: mine ? `${C.shield}33` : "transparent", fontFamily: F.mono, fontSize: 16, color: mine ? C.shield : C.edge, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {mine ? "+1 block" : "block"}
            </div>
          );
        })}
      </div>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <Card glow={done ? C.mint : undefined} style={{ width: 820, padding: "44px 60px", marginTop: -40 }}>
          <div style={{ fontFamily: F.text, fontSize: 24, color: C.haze }}>Your balance on the Solana ledger</div>
          <div style={{ fontFamily: F.display, fontWeight: 700, fontSize: 130, color: done ? C.mint : C.mist, marginTop: 6 }}>
            {(0.00997 * count).toFixed(5)} <span style={{ fontSize: 60, color: C.haze }}>TAZ</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 10, fontFamily: F.mono, fontSize: 22, color: done ? C.mint : C.edge }}>
            <div style={{ width: 14, height: 14, borderRadius: 7, background: done ? C.mint : C.edge }} />
            {done ? "credited · 0.01 TAZ less the 0.3% fee" : "waiting for one block…"}
          </div>
        </Card>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 830, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        <Words text={["Credited after", ["1 block.", C.mint]]} at={beats(3.5)} size={64} />
        <Mono at={beats(5)} size={24}>≈ 90 s on testnet · measured 96 s</Mono>
      </div>
    </Scene>
  );
};

// The coin's faces, as on the page: heads is the ZOL Z, tails a five-petal flower.
const Flower: React.FC<{ size: number }> = ({ size }) => (
  <svg viewBox="-50 -50 100 100" width={size} height={size}>
    {[0, 72, 144, 216, 288].map((a) => (
      <path key={a} transform={`rotate(${a})`} d="M0 -6 C-14 -14 -16 -32 -6 -40 L0 -34 L6 -40 C16 -32 14 -14 0 -6Z" fill={C.mist} />
    ))}
    <circle r="6" fill={C.shield} />
  </svg>
);
const RESULTS = ["H", "T", "H", "H", "T", "H", "H", "T"] as const;

/** 8. Flips in the rollup, one a second, each landing on the beat. */
export const Flips: React.FC<P> = ({ duration }) => {
  const frame = useCurrentFrame();
  const first = beats(2);
  const every = 30; // one flip a second
  const n = Math.max(1, Math.floor((duration - first - 12) / every));
  const k = Math.min(n, Math.max(0, Math.floor((frame - first) / every) + 1)); // flips started
  const local = frame - first - (k - 1) * every;
  const spinning = k > 0 && local < 18;
  const angle = spinning ? (local / 18) * Math.PI * 6 : 0;
  const face = k === 0 ? "H" : spinning && Math.cos(angle) < 0 ? (RESULTS[(k - 1) % 8] === "H" ? "T" : "H") : RESULTS[(k - 1) % 8];
  const landed = k > 0 && !spinning ? k : k - 1;
  const bounce = k > 0 && !spinning ? Math.exp(-(local - 18) / 4) : 0;
  const scaleX = spinning ? Math.abs(Math.cos(angle)) * 0.9 + 0.1 : 1;
  const lift = spinning ? Math.sin((local / 18) * Math.PI) * 110 : 0;
  return (
    <Scene duration={duration}>
      <div style={{ position: "absolute", left: 470, top: 360 - lift, transform: `translate(-50%, -50%) scale(${1 + 0.06 * bounce})` }}>
        <div style={{ width: 360, height: 360, borderRadius: "50%", transform: `scaleX(${scaleX})`, background: `radial-gradient(circle at 35% 30%, ${C.raised}, ${C.night})`, border: `6px solid ${C.shield}`, boxShadow: `0 0 70px ${C.shield}66`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {face === "H" ? <Mark size={170} /> : <Flower size={210} />}
        </div>
      </div>
      <div style={{ position: "absolute", left: 470 - 300, width: 600, top: 620, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        <div style={{ display: "flex", gap: 12 }}>
          {Array.from({ length: n }, (_, i) => {
            const r = RESULTS[i % 8];
            const shown = i < landed;
            return <div key={i} style={{ width: 40, height: 40, borderRadius: 6, border: `2px solid ${shown ? (r === "H" ? C.mint : C.haze) : C.line}`, background: shown && r === "H" ? `${C.mint}55` : "transparent" }} />;
          })}
        </div>
        <Mono at={0} size={22}>{`you call heads · flip ${Math.max(landed, 0)} of ${n}`}</Mono>
        <Mono at={beats(1)} size={20}>in a MagicBlock rollup</Mono>
      </div>
      <div style={{ position: "absolute", left: 960, top: 360, width: 820 }}>
        <Words text={["Every flip", ["≈ 1 second.", C.mint]]} at={beats(1)} size={70} align="left" />
        <div style={{ height: 40 }} />
        <Words text={["Verifiable", ["randomness.", C.shield]]} at={Math.round(duration / 2)} size={70} align="left" />
        <div style={{ height: 22 }} />
        <Mono at={Math.round(duration / 2) + beats(1)} size={22}>neither the player nor the house picks it</Mono>
      </div>
    </Scene>
  );
};

/** 9. Withdraw: the payout address was fixed at the first deposit. */
export const Withdraw: React.FC<P> = ({ duration }) => {
  const frame = useCurrentFrame();
  const lock = useRamp(beats(1.5), beats(2.5), Easing.out(Easing.back(2)));
  const press = interpolate(frame, [beats(5), beats(5.6)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Scene duration={duration}>
      <SlideIn at={0} style={{ left: 150, top: 260 }}>
        <Browser url="zol.cash/play.html" width={900} height={540} clip="withdraw">
          <div style={{ padding: "48px 60px", display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: 46, color: C.mist }}>Withdraw Zcash</div>
            <div style={{ fontFamily: F.text, fontSize: 20, color: C.haze }}>Payout address (fixed at your first deposit)</div>
            <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "18px 22px", borderRadius: 14, border: `1.5px solid ${lock > 0.5 ? C.shield : C.edge}`, background: C.ink }}>
              <div style={{ transform: `translateY(${(1 - lock) * -6}px)` }}><Icon name="lock" size={34} color={lock > 0.5 ? C.shield : C.haze} /></div>
              <div style={{ fontFamily: F.mono, fontSize: 26, color: C.mist }}>utest1q8w…k3vz</div>
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 19, color: C.haze }}>fees: 0.3% + the Zcash network fee</div>
            <div><Button primary pressed={press}>Withdraw</Button></div>
          </div>
          <Tap x={60 + 80} y={48 + 380} at={beats(5)} />
        </Browser>
      </SlideIn>
      <div style={{ position: "absolute", left: 1150, top: 400, width: 680 }}>
        <Words text={["Paid out", ["only to your address.", C.shield]]} at={beats(2.5)} size={64} align="left" />
        <div style={{ height: 24 }} />
        <Mono at={beats(4)} size={22}>the ledger fixes it; every operator checks it</Mono>
      </div>
    </Scene>
  );
};

export { Coin };

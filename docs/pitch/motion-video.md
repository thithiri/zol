# Motion video (60–90 s, music, no voice-over)

An animated explainer of ZOL, cut to music. Where the [demo video](demo-video.md) is a screen
recording with voice-over, this one tells the same story with motion graphics, kinetic text
and short clips of the real pages, so it works muted (social feeds) and loud (a stage).

- **Master:** 75 s. **Cut-downs:** 60 s and 90 s from the same timeline (see [Cuts](#cuts)).
- **Format:** 1920×1080, 30 fps (60 fps if the coin flips look choppy), H.264. Optional 1:1 and
  9:16 social versions reframed from the master.
- **Story:** two worlds that don't meet (private Zcash, public Solana apps), ZOL joins them,
  one player's round trip with the real timings, the privacy payoff, then "build on it".

## Music

- **Mood:** dark, minimal electronic with a pulse (synthwave / future garage territory).
  Confident, not hype. No vocals: on-screen text carries the words.
- **Tempo: 120 BPM**, so one bar is exactly 2 s and the timeline below lands on bars. If the track
  is 118–124 BPM, re-snap the cuts to its bars rather than stretching the music.
- **Shape the track needs** (pick or edit a track that has these, in this order):
  1. 0:00–0:16 sparse intro (pad, a pulse, maybe a filtered beat);
  2. **a drop at 0:16** on the logo reveal;
  3. a driving middle for the round trip (0:16–0:48);
  4. a **breakdown at 0:48** (beat drops out) for the privacy payoff;
  5. the beat back in for developers and a clean **ending hit on the last logo frame**.
- **Where from:** a licensed library (Artlist, Epidemic Sound, Musicbed) or a free library whose
  license covers commercial and online use (YouTube Audio Library, Pixabay Music); keep the
  license or the download receipt with the project. If you generate it with an AI music tool,
  use one whose plan grants commercial rights. Don't use a commercial song you don't hold rights to.
- **Sound design on top** (quiet, under the music): a soft whoosh per scene change, a low
  "seal" thump when ZEC goes into the shielded vault, a tick per coin flip, a bright chime on
  "credited" and on "paid".
- **Mix:** about −14 LUFS integrated for the web, peaks under −1 dBTP. Fade the music in over
  the first 0.5 s and let the ending hit ring out.

## Look

From the site's brand ([`web/src/brand.css`](../../web/src/brand.css)) and the
[logo files](../../brand/):

| Role | Token | Color |
| --- | --- | --- |
| Background | `--ink` / `--night` | `#0c0720` / `#140c2e` |
| Cards, panels | `--raised`, lines `--line` | `#1a1139`, `#2a2150` |
| Text | `--mist`, muted `--haze` | `#edecfa`, `#a39cc8` |
| **Shielded / Zcash / ZOL** | `--shield` | `#a374ff` |
| **Done: credited, paid** | `--mint` | `#45f0c3` |
| **Public / exposed** | `--flare` | `#ff8466` |

- **Type:** Chakra Petch for headlines, IBM Plex Sans for lines of text, IBM Plex Mono for
  amounts, heights and hashes.
- **The one motif:** violet means hidden, coral means public. A coin, a balance or a link
  turns violet when it is shielded and coral when it is visible. Keep that rule everywhere and
  the privacy story reads without words.
- **Zcash and Solana:** name them in type. Use their logos only as their brand guidelines allow.
- **Real UI:** clips of the live pages, framed in a simple floating browser card (rounded
  corners, soft shadow) that moves with the camera. Never mock the UI to look different from
  what zol.cash shows.
- **Text on screen:** at most six words per line, each line held at least 1.5 s; animate in on
  the beat and out on the next one.

## Timeline (75 s master, 120 BPM)

| # | Time | Bars | On screen | Motion | Text | Sound |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 0:00–0:06 | 1–3 | Left: a violet shielded vault holding ZEC. Right: a grid of glowing app tiles (games, markets) | Both halves drift apart; a gap opens down the middle | **Private money.** / **Useful apps.** | Intro pad |
| 2 | 0:06–0:12 | 4–6 | A ZEC coin tries to cross the gap; on the Solana side it turns coral and every tile can see it | Coin crosses, flashes coral, a spotlight follows it | **Today, you pick one.** | Pulse builds |
| 3 | 0:12–0:16 | 7–8 | The gap narrows; the ZOL mark assembles in the middle | Mark draws in from strokes | (none) | Riser into the drop |
| 4 | 0:16–0:20 | 9–10 | Full ZOL logo, violet | **Hit on the drop**; logo settles, halves snap together around it | **Zcash privacy. Solana apps.** | **Drop** |
| 5 | 0:20–0:26 | 11–13 | Browser card: games page, **Start with a passkey**, Touch ID | Card slides in; tap ripple on the button | **Start with a passkey.** / **No seed. No SOL.** | Whoosh, tap |
| 6 | 0:26–0:32 | 14–16 | Faucet card → a 0.01 TAZ note leaves Zcash, sealed violet, into the vault | Note flies into the vault; vault pulses once | **Shielded deposit.** | Seal thump |
| 7 | 0:32–0:36 | 17–18 | Balance card counts up to **0.00997**; a block ticks by | Counter roll; one block icon slides past | **Credited after 1 block.** / `≈ 90 s` (mono, small) | Chime |
| 8 | 0:36–0:44 | 19–22 | Coin flip in the rollup: 4–5 flips, heads/tails landing on the beat | Coin spins, each landing on a kick | **Every flip ≈ 1 second.** / **Verifiable randomness.** | Tick per flip |
| 9 | 0:44–0:48 | 23–24 | Withdraw panel: the fixed payout address, **Withdraw** | Address highlights, locks with a small padlock | **Paid out only to your address.** | Whoosh |
| 10 | 0:48–0:56 | 25–28 | Split screen. Left "What Solana sees": a session key and an amount. Right "What Zcash sees": a shielded transaction. A dashed line between them | **Breakdown**: everything slows; the dashed line frays and dissolves | **Nothing public links the two.** | Beat out, pad only |
| 11 | 0:56–1:00 | 29–30 | Timeline row turns mint: **paid on Zcash** | Row ticks green; a coin lands back in the violet vault | **Back on Zcash, shielded.** / `≈ 1–2 min` (mono, small) | Beat back in, chime |
| 12 | 1:00–1:08 | 31–34 | Code card typing a few lines of a Solana program; three app tiles flip up: Coin flip, ZEC Up/Down, Sealed-bid auction | Typewriter, tiles flip in on beats | **A ZOL app is a Solana program.** / **You write the rules.** | Driving |
| 13 | 1:08–1:14, then 1 s ring-out | 35–37 | Stacked logo, **zol.cash**, "Live on testnet" | Everything clears to the logo; URL types in | **Live on testnet.** / **zol.cash** | **Ending hit** on the last frame |

The timings in scenes 7 and 11 are the real ones from the live testnet on 2026-11-18: a faucet
deposit credited in 96 s, a withdrawal paid on Zcash in 1.3 min. Show them as the waits they are
(`≈ 90 s`, `≈ 1–2 min`) while the animation itself skips the wait.

## Cuts

- **60 s:** drop scene 12 (developers, 8 s) and scene 5 (passkey, 6 s), and shorten scene 8 to
  three flips (4 s instead of 8). That leaves 57 s; hold the closing logo 3 s longer so it ends at
  1:00 on the track's ending, not a fade.
- **90 s:** keep everything and add, after scene 11:
  - **"What the ledger enforces"** (0:08): three short lines tick in: **No wrapped tokens.** /
    **No value created.** / **Payouts only to your address.**, then **Today: three operators.**
    in muted type. Keep "Today": it names what is still trusted.
  - **The auction** (0:06): sealed bids drop in as violet envelopes, open at the reveal, the
    highest one turns mint. **Hidden bids. No trusted hardware.**
- **Optional voice-over:** if a version with voice is needed later, the lines from the
  [demo video](demo-video.md) fit scenes 5–11. Duck the music about 10 dB under the voice.

## What to capture from the live site

Record at 1920×1080 in a clean browser profile at about 125% zoom (as in the demo video), then
use 2–4 s pieces of each as plates inside the browser cards:

- [ ] Games page: **Start with a passkey** and the Touch ID prompt (scene 5)
- [ ] Faucet card: **Get 0.01 TAZ free**, with the house's address ticked (scene 6)
- [ ] Timeline: **credited**, balance **0.00997** (scene 7)
- [ ] Coin flip: **Start table**, "flip away", 4–5 flips (scene 8)
- [ ] Withdraw panel: payout address and fees (scene 9)
- [ ] Timeline: **paid on Zcash** (scene 11)
- [ ] The settlement's Solana transaction in the explorer (scene 10, left half)
- [ ] For the 90 s cut: the auction page during a reveal

**Before capturing**, run the pre-flight from the demo video: operators healthy, faucet grants
left, bankroll above a few stakes, no stale withdrawal waiting.

## How to build it

- **Remotion** (recommended here): the video is a React/TypeScript project, like `web/`. The brand
  CSS and logo SVGs drop straight in, every scene is a component, and cuts are set in code on a
  2 s bar grid (`frame = bar * 60` at 30 fps), so the 60/75/90 s versions render from one source.
  Screen-capture clips go in as `<OffthreadVideo>`.
- **After Effects** (if a motion designer does it): one comp per scene, markers on every bar
  from the track's BPM, and the same palette as global color controls.
- **Either way:** lock the music first, put markers on the bars, then animate to the markers.
  Swapping the track late means re-timing everything.

## Checks before publishing

- Every claim on screen is true of the testnet today: no "mainnet", no "trustless", no speeds
  faster than measured.
- It reads with the sound off (the text alone tells the story) and with it on (hits land on
  cuts).
- Legible on a phone: the smallest text at least 32 px at 1080p.
- The music license is saved with the project files.

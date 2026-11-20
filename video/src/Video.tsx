import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { Background } from "./components/Background";
import { MUSIC, placed, type CutId } from "./cuts";
import { Assemble, LogoHit, PickOne, TwoWorlds } from "./scenes/intro";
import { Credited, Deposit, Flips, Passkey, Withdraw } from "./scenes/journey";
import { Auction, Developers, End, Guarantees, Paid, Privacy } from "./scenes/payoff";

const SCENES: Record<string, React.FC<{ duration: number }>> = {
  twoWorlds: TwoWorlds, pickOne: PickOne, assemble: Assemble, logo: LogoHit,
  passkey: Passkey, deposit: Deposit, credited: Credited, flips: Flips, withdraw: Withdraw,
  privacy: Privacy, paid: Paid, guarantees: Guarantees, auction: Auction, developers: Developers,
};

export const ZolMotion: React.FC<{ cut: CutId; music: boolean }> = ({ cut, music }) => {
  const { scenes, tail } = placed(cut);
  const at = (id: string) => scenes.find((s) => s.id === id);
  const drop = at("logo")?.from ?? 0;
  const quiet = at("privacy");
  return (
    <AbsoluteFill>
      <Background pulseFrom={drop} quietFrom={quiet?.from} quietTo={quiet ? quiet.from + quiet.duration : -1} />
      {scenes.map(({ id, from, duration }) => {
        if (id === "end") {
          return (
            <Sequence key={id} from={from} durationInFrames={duration + tail} name={id}>
              <End duration={duration + tail} hitAt={duration} />
            </Sequence>
          );
        }
        const S = SCENES[id];
        return (
          <Sequence key={id} from={from} durationInFrames={duration} name={id}>
            <S duration={duration} />
          </Sequence>
        );
      })}
      {music && <Audio src={staticFile(MUSIC[cut])} />}
    </AbsoluteFill>
  );
};

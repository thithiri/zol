import React from "react";
import { Composition } from "remotion";
import { placed, type CutId } from "./cuts";
import { FPS, H, W } from "./theme";
import { ZolMotion } from "./Video";

const CUTS: CutId[] = ["75", "60", "90"];

export const Root: React.FC = () => (
  <>
    {CUTS.map((cut) => (
      <Composition
        key={cut}
        id={`ZolMotion${cut}`}
        component={ZolMotion}
        durationInFrames={placed(cut).total}
        fps={FPS}
        width={W}
        height={H}
        defaultProps={{ cut, music: true }}
      />
    ))}
  </>
);

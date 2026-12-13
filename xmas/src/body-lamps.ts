import { type Lamp, lampOf } from "./body-look";
import type { BodyRun } from "./body-run";
import { settle } from "./core/ease";

const GUT_DUSK = 3;
const CLEARING = 0.8;
const DAWN = 1.7;
const NARROWS = 0.7;
const GUT = lampOf("intestine");
const LIVER = lampOf("liver");
const HEART = lampOf("heart");
const SPOUT: Lamp = { ...lampOf("stomach"), near: 0.55 };
const GULLET: Lamp = { reach: 14, near: 0.34, fog: 0.16 };

export type Blend = { from: Lamp; t: number };

export function createLampBlend({ parts, walker, live }: BodyRun): () => Blend | null {
  const { capillary, sinusoid, intestine, heart, vein, artery, stomach, gulp } = parts;
  const blend: Blend = { from: GUT, t: 0 };
  const from = (lamp: Lamp, t: number): Blend => Object.assign(blend, { from: lamp, t: settle(t) });
  return () => {
    const { z } = walker;
    if (live.zone === "esophagus" && gulp.on) return from(GULLET, 1 - gulp.lid);
    if (live.zone === "stomach" && z > stomach.start - DAWN)
      return from(GULLET, (stomach.start - z) / DAWN);
    if (live.zone === "stomach" && z < stomach.pylorusZ() + NARROWS)
      return from(SPOUT, (z - stomach.pylorusZ()) / NARROWS);
    if (live.zone === "intestine" && z > intestine.start - GUT_DUSK)
      return from(SPOUT, (intestine.start - z) / GUT_DUSK);
    if (live.zone === "liver" && z > sinusoid.start)
      return from(GUT, (capillary.start - z) / CLEARING);
    if (live.zone === "heart" && z > heart.start) return from(LIVER, 2 * vein.progress(z));
    if (live.zone === "cortex" && z > artery.end) {
      blend.from = HEART;
      blend.t = artery.progress(z);
      return blend;
    }
    return null;
  };
}

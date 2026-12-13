import { burrowAudio } from "./burrow-audio";
import type { EarthLive } from "./earth-run";
import { mineAudio } from "./mine-audio";
import { zen } from "./zen";

export function wakeAudio(live: EarthLive): void {
  if (live.left) return;
  if (live.audio) {
    live.audio.context.resume().catch((error: unknown) => {
      console.warn("The browser kept the sound asleep:", error);
    });
    return;
  }
  live.audio = zen(live.samples, live.effects);
  hearMine(live);
}

export function hearMine(live: EarthLive): void {
  if (!live.audio || !live.site || live.mine) return;
  const mine = mineAudio(live.audio.context, live.mineSamples);
  const under = burrowAudio(live.audio.context, live.burrowSamples);
  Object.assign(live, { mine, under });
  live.site.creatures.hear(under);
  live.site.creatures.scare((amount) => mine.startle(amount));
}

import type { Random } from "../core/random";

const STRIDE = 0.72;

export type Wetness = {
  plunge: number;
  whirl: number;
  splash: number;
  pop: number;
  walked: number;
  sunk: number;
  breath: number;
};
type Play = (
  name: "squelch-1" | "squelch-2" | "gurgle-1" | "gurgle-2" | "plunge" | "siphon",
  gain: number,
  rate: number,
) => void;

export function juiceSounds(random: Random): (heard: Wetness, play: Play) => void {
  const state = { gone: 0 };
  return (heard, play) => {
    if (heard.plunge > 0) play("plunge", 1.5 * heard.plunge, 0.82);
    if (heard.whirl > 0) play("siphon", 1.2 * heard.whirl, 0.9);
    if (heard.splash > 0) {
      play("squelch-1", 1.1 * heard.splash, 0.42);
      play("gurgle-2", 0.8 * heard.splash, 0.6);
      state.gone = 0;
    }
    if (heard.pop > 0) play("squelch-2", 1.6 * heard.pop + 0.05, 2.3 - 9 * heard.pop);
    state.gone += heard.walked;
    if (state.gone > STRIDE) {
      state.gone = 0;
      play(random() < 0.5 ? "squelch-1" : "squelch-2", 0.3, 0.48 + random() * 0.16);
    }
    if (heard.breath > 0) {
      play("gurgle-2", 0.34, 1.75 + random() * 0.35);
      play("gurgle-1", 0.2, 2.2 + random() * 0.4);
    }
    heard.plunge = 0;
    heard.whirl = 0;
    heard.breath = 0;
    heard.splash = 0;
    heard.pop = 0;
    heard.walked = 0;
  };
}

import { fetchSound } from "../core/sound-file";
import type { Move } from "./fight-moves";
import type { TrialMix } from "./trial-mix";

const NAMES = [
  "cri-moi",
  "cri-chef",
  "effort-moi-1",
  "effort-moi-2",
  "effort-chef-1",
  "effort-chef-2",
  "ko-moi",
  "ko-chef",
  "poing-1",
  "poing-2",
  "annonce-ko",
] as const;

const VOICES = ["moi", "chef"] as const;
const EFFORT = { punch: 0.2, kick: 0.6, sweep: 0.6, air: 0.7, throw: 1 } as const;
const BREATH = 0.7;
const SIDE = 0.25;
const CALL = 0.4;

type Name = (typeof NAMES)[number];
type Who = 0 | 1;

export type FightCries = {
  attack(who: Who, move: Move): void;
  punch(strength: number): void;
  out(who: Who): void;
};

export function createFightCries(ctx: AudioContext, mix: TrialMix): FightCries {
  const buffers = new Map<Name, AudioBuffer>();
  for (const name of NAMES)
    void fetchSound(`finale-audio/${name}`)
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => buffers.set(name, buffer))
      .catch((error: unknown) => console.warn(`The ${name} cry is muted:`, error));
  const spoke = [-9, -9];
  const play = (name: Name, level: number, pan: number, wait = 0): void => {
    const buffer = buffers.get(name);
    if (!buffer) return;
    const playbackRate = wait > 0 ? 1 : 0.97 + Math.random() * 0.06;
    const source = new AudioBufferSourceNode(ctx, { buffer, playbackRate });
    source
      .connect(new GainNode(ctx, { gain: level }))
      .connect(new StereoPannerNode(ctx, { pan }))
      .connect(mix.effects);
    source.start(ctx.currentTime + wait);
  };
  const aside = (who: Who): number => (who === 0 ? -SIDE : SIDE);
  return {
    attack(who, move) {
      const now = ctx.currentTime;
      const voice = VOICES[who];
      if (move === "throw") {
        spoke[who] = now + 1;
        mix.dip(0.6);
        play(`cri-${voice}`, 0.95, aside(who));
        return;
      }
      if (now - (spoke[who] ?? 0) < BREATH || Math.random() > EFFORT[move]) return;
      spoke[who] = now;
      play(`effort-${voice}-${Math.random() < 0.5 ? 1 : 2}`, 0.6, aside(who));
    },
    punch(strength) {
      play(Math.random() < 0.5 ? "poing-1" : "poing-2", 0.45 + 0.45 * strength, 0);
    },
    out(who) {
      mix.dip(0.8);
      play(`ko-${VOICES[who]}`, 0.5, aside(who));
      play("annonce-ko", 1.1, 0, CALL);
    },
  };
}

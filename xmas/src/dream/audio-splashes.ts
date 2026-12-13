import { indices } from "../core/range";
import { STEMS, type Stem } from "./audio-stems";

export function makeSplashes(
  hiss: (delay: number, long: number, f0: number, f1: number, v: number, q: number) => void,
  blip: (delay: number, f: number, v: number, to: AudioNode) => void,
  under: BiquadFilterNode,
  roarG: GainNode,
  ac: AudioContext,
  roarF: BiquadFilterNode,
  thud: (delay: number, f0: number, f1: number, glide: number, long: number, v: number) => void,
  seaG: GainNode,
  want: Map<
    | "toy"
    | "chord"
    | "lead"
    | "drum"
    | "piscine-fond"
    | "piscine-keys"
    | "piscine-pouls"
    | "papier-fond"
    | "papier-piano"
    | "papier-chant"
    | "valse"
    | "coeur",
    number
  >,
  live: Map<
    | "toy"
    | "chord"
    | "lead"
    | "drum"
    | "piscine-fond"
    | "piscine-keys"
    | "piscine-pouls"
    | "papier-fond"
    | "papier-piano"
    | "papier-chant"
    | "valse"
    | "coeur",
    { gain: GainNode; sources: AudioBufferSourceNode[]; started: number }
  >,
  state: { wobble: number },
) {
  return {
    plunge(): void {
      hiss(0, 1.5, 1500, 160, 0.55, 0.6);
      hiss(0.02, 0.5, 4200, 700, 0.22, 0.9);
      for (const _ of indices(0, 26))
        blip(
          0.12 + Math.random() ** 1.6 * 2.4,
          240 + Math.random() * 520,
          0.05 + Math.random() * 0.06,
          under,
        );
    },
    gush(): void {
      hiss(0, 1.1, 900, 3600, 0.34, 0.5);
      hiss(0.25, 2.2, 5200, 2400, 0.1, 0.7);
      for (const _ of indices(0, 16))
        blip(
          0.2 + Math.random() * 1.6,
          260 + Math.random() * 360,
          0.02 + Math.random() * 0.03,
          under,
        );
    },
    breath(): void {
      for (const i of indices(0, 9))
        blip(
          i * 0.05 + Math.random() * 0.25,
          260 + Math.random() * 420,
          0.03 + Math.random() * 0.03,
          under,
        );
    },

    roar(v: number, f: number): void {
      roarG.gain.setTargetAtTime(v, ac.currentTime, v < 0.01 ? 0.5 : 0.14);
      roarF.frequency.setTargetAtTime(f, ac.currentTime, 0.14);
    },

    knock(v: number): void {
      thud(0, 88, 38, 0.1, 0.55, 0.8 * v);
      hiss(0, 0.8, 1500, 240, 0.42 * v, 0.5);
    },
    crash(): void {
      thud(0, 74, 34, 0.12, 0.8, 0.9);
      hiss(0, 1.5, 3000, 320, 0.55, 0.45);
      hiss(0.08, 2.6, 900, 180, 0.35, 0.5);
    },
    slap(v: number): void {
      hiss(0, 0.1, 1300, 380, 0.34 * v, 0.7);
      thud(0, 170, 72, 0.04, 0.1, 0.3 * v);
    },
    scrub(v: number): void {
      hiss(0, 0.17, 2100 + Math.random() * 900, 3600, 0.07 * v, 4);
      hiss(0, 0.2, 420, 820, 0.16 * v, 1.1);
    },

    glop(): void {
      thud(0, 62, 210, 0.15, 0.3, 0.8);
      thud(0.13, 120, 36, 0.4, 1.8, 0.8);
      for (const _ of indices(0, 40))
        blip(
          0.05 + Math.random() ** 1.5 * 2.2,
          160 + Math.random() * 420,
          0.06 + Math.random() * 0.06,
          under,
        );
      hiss(0.3, 2.6, 2600, 140, 0.5, 0.6);
    },
    wade(v: number): void {
      hiss(0, 0.5, 700, 1900, 0.16 * v, 0.8);
      hiss(0.16, 0.45, 2600, 1300, 0.07 * v, 0.9);
      for (const _ of indices(0, 4))
        blip(0.08 + Math.random() * 0.4, 240 + Math.random() * 320, 0.03 * v, under);
    },

    deep(v: number): void {
      seaG.gain.setTargetAtTime(v * 0.5, ac.currentTime, 0.5);
    },

    level(n: Stem, v: number): void {
      want.set(n, v);
    },
    time(n: Stem): number {
      const l = live.get(n);
      return l ? Math.max(0, ac.currentTime - l.started) % STEMS[n] : 0;
    },
    detune(cents: number, spread: number): void {
      const l = live.get("valse");
      if (l)
        l.sources.forEach((s, i) => {
          s.detune.setTargetAtTime(cents + (i ? spread : 0), ac.currentTime, 0.4);
        });
      state.wobble = spread;
    },
  };
}

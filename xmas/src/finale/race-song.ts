import { fetchSound } from "../core/sound-file";
import { createWind } from "./race-wind";

const STEMS = { band: "course-groupe", low: "course-grave", high: "course-aigu" } as const;
const ORIGIN = 0.03;
const BAR = 1.6;
const RACE: readonly [number, number] = [4, 32];
const LAST: readonly [number, number] = [32, 40];
const FALL = 40;
const SEAM = 0.025;
const FULL = 0.92;
const QUIET = 0.12;
const CHOKED = 0.45;
const MOUTH = 7;

type Name = keyof typeof STEMS;
type Part = { readonly source: AudioBufferSourceNode; readonly seam: GainNode };

export type RaceSong = {
  open(): Promise<void>;
  play(): void;
  last(): void;
  fall(): void;
  land(): void;
  lean(lead: number, side: number): void;
  choke(who: "low" | "high"): void;
  mouth(): number;
  free(): void;
};

const NAMES: readonly Name[] = ["band", "low", "high"];
const at = (bar: number): number => ORIGIN + bar * BAR;

export function createRaceSong(ctx: AudioContext, out: AudioNode): RaceSong {
  const files = NAMES.map((name) =>
    fetchSound(`music/${STEMS[name]}`).catch((error: unknown) => {
      console.warn(`The race plays without ${STEMS[name]}`, error);
      return null;
    }),
  );
  const buffers = new Map<Name, AudioBuffer>();
  const voice = (): { gain: GainNode; tone: BiquadFilterNode } => ({
    gain: new GainNode(ctx, { gain: FULL }),
    tone: new BiquadFilterNode(ctx, { type: "lowpass", frequency: 18000 }),
  });
  const lines = { band: voice(), low: voice(), high: voice() };
  const pan = new StereoPannerNode(ctx);
  const ear = new AnalyserNode(ctx, { fftSize: 512 });
  lines.band.gain.connect(lines.band.tone).connect(out);
  lines.low.gain.connect(lines.low.tone).connect(out);
  lines.high.gain.connect(lines.high.tone).connect(pan).connect(out);
  const wind = createWind(ctx, out);
  const wave = new Float32Array(ear.fftSize);
  const state: {
    opening: Promise<void> | null;
    take: readonly Part[];
    from: number;
    began: number;
    ended: boolean;
    open: number;
  } = { opening: null, take: [], from: 0, began: 0, ended: false, open: 0 };
  const start = (offset: number, when: number, loop: readonly [number, number] | null): void => {
    const rise = state.take.length > 0 ? SEAM : 0.002;
    const take = NAMES.flatMap((name) => {
      const buffer = buffers.get(name);
      if (!buffer) return [];
      const source = new AudioBufferSourceNode(ctx, { buffer });
      if (loop) Object.assign(source, { loop: true, loopStart: at(loop[0]), loopEnd: at(loop[1]) });
      const seam = new GainNode(ctx, { gain: 0 });
      seam.gain.setValueAtTime(0, when);
      seam.gain.linearRampToValueAtTime(1, when + rise);
      source.connect(seam).connect(lines[name].gain);
      if (name === "high") seam.connect(ear);
      source.start(when, offset);
      return [{ source, seam }];
    });
    for (const old of state.take) {
      old.seam.gain.setValueAtTime(1, when);
      old.seam.gain.linearRampToValueAtTime(0, when + SEAM);
      old.source.stop(when + SEAM);
    }
    state.take = take;
    state.from = offset;
    state.began = when;
  };
  return {
    open() {
      state.opening ??= Promise.all(files).then(async (found) => {
        for (const [i, name] of NAMES.entries()) {
          const data = found[i];
          if (data) buffers.set(name, await ctx.decodeAudioData(data.slice(0)));
        }
      });
      return state.opening;
    },
    play() {
      state.ended = false;
      start(at(0), ctx.currentTime + 0.02, RACE);
    },
    last() {
      const bars = Math.ceil((ctx.currentTime + 0.05 - state.began + state.from - at(0)) / BAR);
      start(at(LAST[0]), state.began + at(bars) - state.from, LAST);
    },
    fall() {
      if (state.ended) return;
      state.ended = true;
      wind.rush();
      start(at(FALL), ctx.currentTime + 0.02, null);
    },
    land: wind.land,
    lean(lead, side) {
      const now = ctx.currentTime;
      const theirs = Math.max(0, Math.min(1, 1 + lead));
      const mine = Math.max(0, Math.min(1, 1 - lead));
      lines.high.gain.gain.setTargetAtTime(FULL * (QUIET + (1 - QUIET) * theirs), now, 0.09);
      lines.low.gain.gain.setTargetAtTime(FULL * (QUIET + (1 - QUIET) * mine), now, 0.09);
      pan.pan.setTargetAtTime(side, now, 0.15);
    },
    choke(who) {
      const now = ctx.currentTime;
      const { frequency } = lines[who].tone;
      frequency.cancelScheduledValues(now);
      frequency.setValueAtTime(260, now);
      frequency.setValueAtTime(260, now + CHOKED * 0.6);
      frequency.exponentialRampToValueAtTime(18000, now + CHOKED);
    },
    mouth() {
      ear.getFloatTimeDomainData(wave);
      const power = wave.reduce((sum, v) => sum + v * v, 0) / wave.length;
      const want = Math.min(1, Math.sqrt(power) * MOUTH);
      state.open += (want - state.open) * (want > state.open ? 0.7 : 0.35);
      return state.open;
    },
    free() {
      for (const part of state.take) part.source.stop();
      wind.free();
      state.take = [];
      buffers.clear();
    },
  };
}

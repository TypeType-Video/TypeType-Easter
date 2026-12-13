import { fetchSound } from "../core/sound-file";
import { HALF_BAR } from "../drag/drag-time";
import { BAR } from "./score";

const FILES = ["chute-lampe", "revanche"] as const;
const ORIGIN = 0.03;
const FIRST = 2;
const SEAM = 0.03;
const LOST = 0.4;
const BEND = 0.25;
const SINK = 0.28;
const OPEN = 18000;

export const ATTACK = 18 * HALF_BAR;

export type DuelSong = {
  readonly time: number;
  open(): Promise<void>;
  drop(from: number): void;
  pace(t: number, dt: number): number;
  seek(bar: number): void;
  choke(): void;
};

type Part = { readonly source: AudioBufferSourceNode; readonly seam: GainNode };

const at = (bar: number): number => ORIGIN + bar * BAR;

export function createDuelSong(ctx: AudioContext, out: AudioNode): DuelSong {
  const files = FILES.map((name) =>
    fetchSound(`music/${name}`).catch((error: unknown) => {
      console.warn(`The duel plays without ${name}`, error);
      return null;
    }),
  );
  const state: {
    opening: Promise<void> | null;
    fall: AudioBuffer | null;
    song: AudioBuffer | null;
    parts: Part[];
    start: number | null;
  } = { opening: null, fall: null, song: null, parts: [], start: null };
  const tone = new BiquadFilterNode(ctx, { type: "lowpass", frequency: OPEN });
  tone.connect(out);
  const play = (buffer: AudioBuffer | null, when: number, offset: number): void => {
    if (!buffer) return;
    const source = new AudioBufferSourceNode(ctx, { buffer });
    const seam = new GainNode(ctx, { gain: 0 });
    seam.gain.setValueAtTime(0, when);
    seam.gain.linearRampToValueAtTime(1, when + SEAM);
    source.connect(seam).connect(tone);
    source.start(when, offset);
    state.parts.push({ source, seam });
  };
  const quiet = (when: number, long = SEAM): void => {
    for (const { source, seam } of state.parts) {
      seam.gain.cancelScheduledValues(when);
      seam.gain.setValueAtTime(1, when);
      seam.gain.linearRampToValueAtTime(0, when + long);
      source.stop(when + long);
    }
    state.parts = [];
  };
  const heard = (): number => ctx.currentTime - (ctx.outputLatency || 0);
  const time = (): number => (state.start === null ? -1 : heard() - state.start);
  return {
    get time() {
      return time();
    },
    open() {
      state.opening ??= Promise.all(files).then(async ([fall, song]) => {
        if (fall) state.fall = await ctx.decodeAudioData(fall.slice(0));
        if (song) state.song = await ctx.decodeAudioData(song.slice(0));
      });
      return state.opening;
    },
    drop(from) {
      const now = ctx.currentTime + 0.01;
      if (state.parts.length > 0) quiet(now);
      state.start = now - from;
      play(state.fall, now, from);
      play(state.song, state.start + ATTACK - SEAM, at(FIRST) - SEAM);
    },
    pace(t, dt) {
      const late = time() - (t + dt);
      if (state.start === null || Math.abs(late) > LOST) return Math.max(0, dt + late);
      return dt + Math.max(-BEND * dt, Math.min(BEND * dt, late));
    },
    seek(bar) {
      const now = ctx.currentTime + 0.03;
      quiet(now);
      tone.frequency.cancelScheduledValues(now);
      tone.frequency.setValueAtTime(OPEN, now);
      state.start = now + SEAM - ATTACK - bar * BAR;
      play(state.song, now, at(FIRST + bar) - SEAM);
    },
    choke() {
      const now = ctx.currentTime;
      const { frequency } = tone;
      frequency.cancelScheduledValues(now);
      frequency.setValueAtTime(OPEN, now);
      frequency.exponentialRampToValueAtTime(200, now + SINK);
      for (const { source } of state.parts) {
        source.playbackRate.setValueAtTime(1, now);
        source.playbackRate.linearRampToValueAtTime(0.35, now + SINK);
      }
      quiet(now, SINK);
    },
  };
}

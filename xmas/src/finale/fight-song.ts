import { fetchSound } from "../core/sound-file";

const FILES = ["toit", "toit-montee"] as const;
const CLIMB = 2 * (240 / 140);
const ORIGIN = 0.03;
const BAR = 240 / 140;
const LOOP: readonly [number, number] = [2, 42];
const SINK = 2.3;
const SEAM = 0.03;
const OPEN = 18000;
const CLOSED = 420;
const STUNNED = 2.2;

export type FightSong = {
  open(): Promise<void>;
  rise(rest: number): void;
  play(): void;
  choke(): void;
  sink(): void;
  free(): void;
};

type Part = { readonly source: AudioBufferSourceNode; readonly seam: GainNode };

const at = (bar: number): number => ORIGIN + bar * BAR;

export function createFightSong(ctx: AudioContext, out: AudioNode): FightSong {
  const files = FILES.map((name) =>
    fetchSound(`music/${name}`).catch((error: unknown) => {
      console.warn(`The fight plays without ${name}`, error);
      return null;
    }),
  );
  const tone = new BiquadFilterNode(ctx, { type: "lowpass", frequency: OPEN });
  tone.connect(out);
  const state: {
    opening: Promise<void> | null;
    buffer: AudioBuffer | null;
    climb: AudioBuffer | null;
    part: Part | null;
    ended: boolean;
    rising: boolean;
  } = { opening: null, buffer: null, climb: null, part: null, ended: false, rising: false };
  const quiet = (when: number, seconds: number): void => {
    if (!state.part) return;
    const { source, seam } = state.part;
    seam.gain.setValueAtTime(1, when);
    seam.gain.linearRampToValueAtTime(0, when + seconds);
    source.stop(when + seconds);
    state.part = null;
  };
  const start = (): void => {
    const when = ctx.currentTime + 0.01;
    const rise = state.part ? SEAM : 0.002;
    quiet(when, SEAM);
    if (!state.buffer) return;
    const source = new AudioBufferSourceNode(ctx, {
      buffer: state.buffer,
      loop: true,
      loopStart: at(LOOP[0]),
      loopEnd: at(LOOP[1]),
    });
    const seam = new GainNode(ctx, { gain: 0 });
    seam.gain.setValueAtTime(0, when);
    seam.gain.linearRampToValueAtTime(1, when + rise);
    source.connect(seam).connect(tone);
    source.start(when, at(0));
    state.part = { source, seam };
  };
  return {
    open() {
      state.opening ??= Promise.all(files).then(async ([song, climb]) => {
        if (song) state.buffer = await ctx.decodeAudioData(song.slice(0));
        if (climb) state.climb = await ctx.decodeAudioData(climb.slice(0));
      });
      return state.opening;
    },
    rise(rest) {
      if (state.rising || !state.climb) return;
      state.rising = true;
      const source = new AudioBufferSourceNode(ctx, { buffer: state.climb });
      source.connect(out);
      source.start(ctx.currentTime + Math.max(0, rest - CLIMB), Math.max(0, CLIMB - rest));
    },
    play() {
      state.ended = false;
      state.rising = false;
      tone.frequency.cancelScheduledValues(ctx.currentTime);
      tone.frequency.setValueAtTime(OPEN, ctx.currentTime);
      start();
    },
    choke() {
      const now = ctx.currentTime;
      const { frequency } = tone;
      frequency.cancelScheduledValues(now);
      frequency.setValueAtTime(OPEN, now);
      frequency.exponentialRampToValueAtTime(CLOSED, now + 0.08);
      frequency.setValueAtTime(CLOSED, now + STUNNED * 0.5);
      frequency.exponentialRampToValueAtTime(OPEN, now + STUNNED);
    },
    sink() {
      if (state.ended) return;
      state.ended = true;
      const now = ctx.currentTime;
      const { frequency } = tone;
      frequency.cancelScheduledValues(now);
      frequency.setValueAtTime(OPEN, now);
      frequency.exponentialRampToValueAtTime(CLOSED / 2, now + SINK);
      state.part?.source.playbackRate.setValueAtTime(1, now);
      state.part?.source.playbackRate.linearRampToValueAtTime(0.5, now + SINK);
      quiet(now, SINK);
    },
    free() {
      if (!state.ended) quiet(ctx.currentTime, 0.4);
      state.buffer = null;
    },
  };
}

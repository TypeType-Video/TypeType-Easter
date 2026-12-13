import { fetchSound } from "../core/sound-file";
import type { MusicClock } from "../music/clock";
import { BAR } from "./time";
import type { Passing } from "./trial";

const SONG = "music/gorge";
const WHIZ = "fall-audio/whiz";
const PRELUDE = BAR * 2;
const LEAD = 0.08;

function bytes(url: string): Promise<ArrayBuffer | null> {
  return fetchSound(url).catch((error: unknown) => {
    console.warn(`The fall plays without ${url}`, error);
    return null;
  });
}

export function createGorgeAudio(ctx: AudioContext, out: AudioNode, clock: MusicClock) {
  const files = { song: bytes(SONG), whiz: bytes(WHIZ) };
  const level = new GainNode(ctx);
  level.connect(out);
  const state: {
    song: AudioBuffer | null;
    whiz: AudioBuffer | null;
    node: AudioBufferSourceNode | null;
    before: AudioBufferSourceNode | null;
    from: number;
    began: number;
  } = {
    song: null,
    whiz: null,
    node: null,
    before: null,
    from: 0,
    began: Number.POSITIVE_INFINITY,
  };
  const decode = async (file: Promise<ArrayBuffer | null>): Promise<AudioBuffer | null> => {
    const data = await file;
    return data && ctx.decodeAudioData(data.slice(0));
  };
  const ramp = (from: number, to: number, start: number, seconds: number): void => {
    level.gain.cancelScheduledValues(start);
    level.gain.setValueAtTime(from, start);
    level.gain.linearRampToValueAtTime(to, start + seconds);
  };
  const source = (offset: number, at: number, seconds?: number): AudioBufferSourceNode => {
    const node = new AudioBufferSourceNode(ctx, { buffer: state.song });
    node.start(at, offset, seconds);
    return node;
  };
  const begin = (from: number, at: number): void => {
    state.node?.stop();
    state.node = source(from, at);
    state.node.connect(level);
    state.from = from;
    state.began = at;
  };
  return {
    async open(): Promise<void> {
      if (state.song) return;
      const [song, whiz] = await Promise.all([decode(files.song), decode(files.whiz)]);
      state.song = song;
      state.whiz = whiz;
    },
    now: () => state.from + clock.heard() - state.began,
    timeOf: (t: number) => state.began + t - state.from,
    prelude(seconds: number): void {
      const start = ctx.currentTime + Math.max(LEAD, seconds - PRELUDE);
      const at = start + PRELUDE;
      const deep = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 180, Q: 0.6 });
      const rise = new GainNode(ctx, { gain: 0 });
      deep.frequency.setValueAtTime(180, start);
      deep.frequency.exponentialRampToValueAtTime(900, at - BAR / 4);
      deep.frequency.exponentialRampToValueAtTime(16000, at);
      rise.gain.setValueAtTime(0, start);
      rise.gain.linearRampToValueAtTime(1, at - 0.01);
      rise.gain.linearRampToValueAtTime(0, at + 0.01);
      source(0, start, PRELUDE + 0.02)
        .connect(deep)
        .connect(rise)
        .connect(out);
      level.gain.cancelScheduledValues(0);
      level.gain.setValueAtTime(1, ctx.currentTime);
      begin(0, at);
    },
    cancel(): void {
      state.before?.stop();
      state.node?.stop();
      state.before = null;
      state.node = null;
      state.began = Number.POSITIVE_INFINITY;
    },
    play(from: number): void {
      ramp(0, 1, ctx.currentTime, 0.25);
      begin(from, ctx.currentTime + LEAD);
    },
    sink(seconds: number): void {
      const now = ctx.currentTime;
      ramp(1, 0, now, seconds);
      state.node?.playbackRate.setValueAtTime(1, now);
      state.node?.playbackRate.exponentialRampToValueAtTime(0.25, now + seconds);
      state.node?.stop(now + seconds + 0.05);
      state.node = null;
    },
    thud(): void {
      const now = ctx.currentTime;
      const low = new OscillatorNode(ctx, { frequency: 95 });
      const body = new GainNode(ctx, { gain: 0.75 });
      low.frequency.setValueAtTime(95, now);
      low.frequency.exponentialRampToValueAtTime(34, now + 0.2);
      body.gain.setValueAtTime(0.75, now);
      body.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      low.connect(body).connect(out);
      low.start(now);
      low.stop(now + 0.4);
      ramp(0.35, 1, now, 0.5);
    },
    whiz({ side, near }: Passing): void {
      if (!state.whiz) return;
      const node = new AudioBufferSourceNode(ctx, {
        buffer: state.whiz,
        playbackRate: 0.85 + Math.random() * 0.3,
      });
      const pan = new StereoPannerNode(ctx, { pan: Math.max(-1, Math.min(1, side)) });
      node
        .connect(new GainNode(ctx, { gain: 0.28 * near }))
        .connect(pan)
        .connect(out);
      node.start();
    },
    free(): void {
      state.before = null;
      state.node = null;
      state.song = null;
    },
  };
}

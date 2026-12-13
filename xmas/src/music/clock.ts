import { STEP } from "./m1-score";

export type MusicClock = {
  seconds(): number;
  step(): number;
  heard(): number;
  set(from: number, at: number): void;
};

const STALE = 0.1;

export function createMusicClock(ctx: AudioContext): MusicClock {
  const start = { from: 0, at: Number.POSITIVE_INFINITY };
  function heard(): number {
    const stamp = ctx.getOutputTimestamp?.();
    const context = stamp?.contextTime;
    const performed = stamp?.performanceTime;
    if (context !== undefined && performed !== undefined && performed > 0) {
      return context + Math.min(STALE, Math.max(0, performance.now() - performed) / 1000);
    }
    return ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
  }
  return {
    heard,
    seconds: () => start.from * STEP + heard() - start.at,
    step: () => start.from + (heard() - start.at) / STEP,
    set(from, at) {
      start.from = from;
      start.at = at;
    },
  };
}

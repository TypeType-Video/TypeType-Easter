const CEILING = -2;
const RATIO = 20;
const DIP = 0.5;

export type TrialMix = {
  readonly music: AudioNode;
  readonly effects: AudioNode;
  dip(level: number): void;
};

export function createTrialMix(ctx: AudioContext, out: AudioNode): TrialMix {
  const music = new GainNode(ctx);
  const effects = new GainNode(ctx);
  const limit = new DynamicsCompressorNode(ctx, {
    threshold: CEILING,
    ratio: RATIO,
    knee: 0,
    attack: 0.002,
    release: 0.14,
  });
  const makeup = -CEILING * (1 - 1 / RATIO) * 0.6;
  const level = new GainNode(ctx, { gain: 10 ** (-makeup / 20) });
  music.connect(limit);
  effects.connect(limit);
  limit.connect(level).connect(out);
  return {
    music,
    effects,
    dip(amount) {
      const now = ctx.currentTime;
      music.gain.cancelScheduledValues(now);
      music.gain.setTargetAtTime(1 - DIP * amount, now, 0.02);
      music.gain.setTargetAtTime(1, now + 0.25, 0.3);
    },
  };
}

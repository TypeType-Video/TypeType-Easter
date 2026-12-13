const SECONDS = 2;
const LOUD = 0.5;

export type Wind = { rush(): void; land(): void; free(): void };

export function createWind(ctx: AudioContext, out: AudioNode): Wind {
  const state: { air: AudioBufferSourceNode | null } = { air: null };
  const buffer = new AudioBuffer({
    length: SECONDS * ctx.sampleRate,
    numberOfChannels: 2,
    sampleRate: ctx.sampleRate,
  });
  for (const side of [0, 1]) {
    const data = buffer.getChannelData(side);
    data.forEach((_, i) => {
      data[i] = Math.random() * 2 - 1;
    });
  }
  const body = new BiquadFilterNode(ctx, { type: "bandpass", frequency: 180, Q: 0.6 });
  const dull = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 1800 });
  const gain = new GainNode(ctx, { gain: 0 });
  body.connect(dull).connect(gain).connect(out);
  return {
    rush() {
      if (state.air) return;
      const now = ctx.currentTime;
      const air = new AudioBufferSourceNode(ctx, { buffer, loop: true });
      air.connect(body);
      air.start(now);
      state.air = air;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(LOUD * 0.35, now + 1.6);
      gain.gain.linearRampToValueAtTime(LOUD, now + 3.8);
      body.frequency.cancelScheduledValues(now);
      body.frequency.setValueAtTime(180, now);
      body.frequency.exponentialRampToValueAtTime(760, now + 4.5);
    },
    land() {
      const { air } = state;
      if (!air) return;
      const now = ctx.currentTime;
      state.air = null;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.45);
      air.stop(now + 0.5);
    },
    free() {
      state.air?.stop();
      state.air = null;
    },
  };
}

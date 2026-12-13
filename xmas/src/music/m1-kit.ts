import type { Random } from "../core/random";
import { times } from "../core/range";

export function mtof(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

export type Kit = {
  readonly white: AudioBuffer;
  readonly hall: AudioBuffer;
  readonly room: AudioBuffer;
  shaper(amount: number): WaveShaperNode;
};

const SHAPER_POINTS = 1024;
const DETUNES = [-22, -14, -6, 0, 6, 14, 22];

export function createKit(ctx: AudioContext, random: Random): Kit {
  function noiseBuffer(
    seconds: number,
    channels: number,
    fade: (i: number, n: number) => number,
  ): AudioBuffer {
    const n = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(channels, n, ctx.sampleRate);
    times(channels, (c) => {
      const data = buffer.getChannelData(c);
      times(n, (i) => {
        data[i] = (random() * 2 - 1) * fade(i, n);
      });
    });
    return buffer;
  }
  const shapers = new Map<number, Float32Array>();
  return {
    white: noiseBuffer(1, 1, () => 1),
    hall: noiseBuffer(6, 2, (i, n) => (1 - i / n) ** 2.2),
    room: noiseBuffer(3.5, 2, (i, n) => (1 - i / n) ** 3),
    shaper(amount) {
      const known = shapers.get(amount);
      const curve =
        known ??
        Float32Array.from({ length: SHAPER_POINTS }, (_, i) =>
          Math.tanh(((i / (SHAPER_POINTS - 1)) * 2 - 1) * amount),
        );
      shapers.set(amount, curve);
      return new WaveShaperNode(ctx, { curve });
    },
  };
}

export type Voices = {
  readonly nodes: AudioScheduledSourceNode[];
  gain(v: number): GainNode;
  osc(type: OscillatorType, f: number, start?: number, end?: number | null): OscillatorNode;
  filter(type: BiquadFilterType, frequency: number, Q?: number): BiquadFilterNode;
  hit(
    t: number,
    type: BiquadFilterType,
    freq: number,
    q: number,
    vol: number,
    dec: number,
    to: AudioNode,
  ): void;
  supersaw(to: AudioNode, m: number, vol: number, mods: AudioNode[]): OscillatorNode[];
};

export function createVoices(ctx: AudioContext, kit: Kit, random: Random): Voices {
  const nodes: AudioScheduledSourceNode[] = [];
  function gain(v: number): GainNode {
    return new GainNode(ctx, { gain: v });
  }
  function osc(
    type: OscillatorType,
    f: number,
    start = ctx.currentTime,
    end: number | null = null,
  ): OscillatorNode {
    const o = new OscillatorNode(ctx, { type, frequency: f });
    o.start(start);
    if (end !== null) o.stop(end);
    else nodes.push(o);
    return o;
  }
  function filter(type: BiquadFilterType, frequency: number, Q = 1): BiquadFilterNode {
    return new BiquadFilterNode(ctx, { type, frequency, Q });
  }
  return {
    nodes,
    gain,
    osc,
    filter,
    hit(t, type, freq, q, vol, dec, to) {
      const n = new AudioBufferSourceNode(ctx, { buffer: kit.white });
      const g = gain(0);
      g.gain.setValueAtTime(vol, t);
      g.gain.setTargetAtTime(0, t, dec);
      n.connect(filter(type, freq, q))
        .connect(g)
        .connect(to);
      n.start(t, random() * 0.5);
      n.stop(t + dec * 8);
    },
    supersaw(to, m, vol, mods) {
      const g = gain(vol);
      g.connect(to);
      return DETUNES.map((d) => {
        const o = osc("sawtooth", mtof(m));
        o.detune.value = d;
        for (const mod of mods) mod.connect(o.detune);
        o.connect(g);
        return o;
      });
    },
  };
}

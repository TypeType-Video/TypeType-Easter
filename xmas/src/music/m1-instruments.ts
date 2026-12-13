import type { Graph } from "./m1-graph";
import { SUB } from "./m1-graph";
import { type Kit, mtof } from "./m1-kit";

export type Instruments = {
  cowbell(t: number, m: number, vol: number): void;
  pluck(m: number, t: number): void;
  chip(m: number, t: number, d: number, vol: number): void;
  kick(t: number): void;
  riser(t: number, d: number, from: number, to: number, vol: number): void;
  sub(t: number, m: number, d: number): void;
  key(t: number, m: number, vol: number, long: boolean): void;
  drop(t: number): void;
};

const PARTIALS = [
  [1, 1, 0],
  [2, 0.25, 3],
  [3, 0.07, -4],
] as const;

export function createInstruments(ctx: AudioContext, kit: Kit, g: Graph): Instruments {
  const { gain, osc, filter, hit } = g.voices;
  return {
    cowbell(t, m, vol) {
      const f = mtof(m);
      const bp = filter("bandpass", Math.min(2600, f * 2.2), 1.2);
      const env = gain(0);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(vol, t + 0.002);
      env.gain.setTargetAtTime(vol * 0.35, t + 0.01, 0.03);
      env.gain.setTargetAtTime(0, t + 0.06, 0.09);
      for (const r of [1, 1.48]) osc("square", f * r, t, t + 0.6).connect(bp);
      bp.connect(env).connect(g.bellF);
    },
    pluck(m, t) {
      const o = osc("sawtooth", mtof(m), t, t + 0.045 * 6);
      const env = gain(0);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(0.38, t + 0.004);
      env.gain.setTargetAtTime(0, t + 0.004, 0.045);
      o.connect(env).connect(g.bassF);
    },
    chip(m, t, d, vol) {
      const o = osc("square", mtof(m), t, t + d + 0.05);
      const env = gain(0);
      env.gain.setValueAtTime(vol, t);
      env.gain.setTargetAtTime(0, t + d * 0.85, 0.015);
      o.connect(env);
      env.connect(g.out);
      env.connect(g.dl);
    },
    kick(t) {
      const o = osc("sine", 140, t, t + 0.4);
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
      const env = gain(0);
      env.gain.setValueAtTime(0.9, t);
      env.gain.setTargetAtTime(0, t, 0.09);
      o.connect(env).connect(g.drums);
      g.pump.gain.setValueAtTime(0.4, t);
      g.pump.gain.setTargetAtTime(1, t + 0.02, 0.07);
      g.subBus.gain.setValueAtTime(SUB * 0.3, t);
      g.subBus.gain.setTargetAtTime(SUB, t + 0.03, 0.06);
    },
    riser(t, d, from, to, vol) {
      const n = new AudioBufferSourceNode(ctx, { buffer: kit.white, loop: true });
      const band = filter("bandpass", from, 2);
      band.frequency.setValueAtTime(from, t);
      band.frequency.exponentialRampToValueAtTime(to, t + d);
      const env = gain(0);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(vol, t + d);
      env.gain.setValueAtTime(0, t + d + 0.01);
      n.connect(band).connect(env);
      env.connect(g.out);
      env.connect(g.hall);
      n.start(t);
      n.stop(t + d + 0.05);
    },
    sub(t, m, d) {
      const f = mtof(m);
      const o = osc("sine", f * 1.5, t, t + d + 0.3);
      o.frequency.setValueAtTime(f * 1.5, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
      const env = gain(0);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(1, t + 0.006);
      env.gain.setTargetAtTime(0.7, t + 0.02, 0.15);
      env.gain.setTargetAtTime(0, t + d, 0.06);
      o.connect(env).connect(kit.shaper(1.4)).connect(g.subBus);
    },
    key(t, m, vol, long) {
      const f = mtof(m);
      const env = gain(0);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(vol, t + 0.008);
      env.gain.setTargetAtTime(vol * 0.5, t + 0.015, 0.2);
      env.gain.setTargetAtTime(0, t + (long ? 0.6 : 0.12), long ? 1 : 0.12);
      for (const [r, v, det] of PARTIALS) {
        const o = osc(r === 1 ? "sine" : "triangle", f * r, t, t + (long ? 4.5 : 1.2));
        o.detune.value = det;
        o.connect(gain(v)).connect(env);
      }
      env.connect(g.keysF);
      hit(t, "lowpass", 340, 0.7, vol * 0.2, 0.015, g.keysOut);
    },
    drop(t) {
      const boom = osc("sine", 62, t, t + 4);
      boom.frequency.setValueAtTime(62, t);
      boom.frequency.exponentialRampToValueAtTime(30, t + 1.8);
      const bg = gain(0);
      bg.gain.setValueAtTime(0, t);
      bg.gain.linearRampToValueAtTime(0.85, t + 0.03);
      bg.gain.setTargetAtTime(0, t + 0.15, 0.7);
      boom.connect(bg).connect(g.master);
      bg.connect(gain(0.25)).connect(g.hall);
      for (const bus of [g.pump, g.drums, g.bell]) {
        bus.gain.cancelScheduledValues(t);
        bus.gain.setTargetAtTime(0, t, 0.08);
        bus.gain.setTargetAtTime(bus === g.drums ? 0.9 : 1, t + 2.5, 0.8);
      }
      g.choirIn.gain.cancelScheduledValues(t);
      g.choirIn.gain.setTargetAtTime(1.3, t, 0.3);
      g.choirIn.gain.setTargetAtTime(0.9, t + 2.5, 1);
    },
  };
}

import { createDidge } from "./m1-didge";
import { type Kit, mtof, type Voices } from "./m1-kit";
import { STEP, type Step } from "./m1-score";

export const SUB = 0.38;

export type Graph = {
  readonly voices: Voices;
  readonly master: AudioNode;
  readonly out: GainNode;
  readonly hall: ConvolverNode;
  readonly bend: ConstantSourceNode;
  readonly pump: GainNode;
  readonly drums: GainNode;
  readonly padF: BiquadFilterNode;
  readonly pad: OscillatorNode[][];
  readonly choirIn: GainNode;
  readonly choir: OscillatorNode[];
  readonly gate: GainNode;
  readonly gatev: OscillatorNode[][];
  readonly dl: DelayNode;
  readonly bellF: BiquadFilterNode;
  readonly bell: GainNode;
  readonly acidF: BiquadFilterNode;
  readonly ao: OscillatorNode;
  readonly ae: GainNode;
  readonly bassF: BiquadFilterNode;
  readonly lead: GainNode;
  readonly leadv: OscillatorNode[];
  readonly subBus: GainNode;
  readonly keysF: BiquadFilterNode;
  readonly keysOut: GainNode;
  readonly breathe: ((s: Step, t: number) => void) | null;
};

const FORMANTS = [
  [700, 1150],
  [450, 800],
] as const;

export function createGraph(
  ctx: AudioContext,
  kit: Kit,
  voices: Voices,
  master: AudioNode,
  first: Step,
  didge: AudioBuffer | undefined,
): Graph {
  const { nodes, gain, osc, filter, supersaw } = voices;
  const out = new GainNode(ctx, { gain: 0 });
  const soft = new BiquadFilterNode(ctx, { type: "highshelf", frequency: 4200, gain: -5 });
  soft.connect(master);
  out.gain.setTargetAtTime(1, ctx.currentTime, 0.3);
  out.connect(soft);
  out
    .connect(new GainNode(ctx, { gain: 0.45 }))
    .connect(new ConvolverNode(ctx, { buffer: kit.room }))
    .connect(soft);
  const bend = new ConstantSourceNode(ctx, { offset: 0 });
  bend.start();
  nodes.push(bend);
  const dg = gain(9);
  osc("sine", 0.12).connect(dg);
  const mods = [bend, dg];
  const hall = new ConvolverNode(ctx, { buffer: kit.hall });
  hall.connect(gain(0.55)).connect(out);
  const pump = gain(1);
  pump.connect(out);
  pump.connect(hall);
  const drums = gain(0.9);
  drums.connect(out);
  drums.connect(gain(0.15)).connect(hall);
  const padF = filter("lowpass", 400, 1.5);
  padF.connect(pump);
  const pad = first.chord.map((m) => supersaw(padF, m - 12, 0.024, mods));
  const choirIn = gain(0.9);
  for (const pair of FORMANTS) {
    pair.forEach((f, k) => {
      choirIn
        .connect(filter("bandpass", f, 8))
        .connect(gain(k ? 0.4 : 1))
        .connect(pump);
    });
  }
  const vg = gain(10);
  osc("sine", 4.6).connect(vg);
  const choir = first.chord.map((m) => {
    const o = osc("sawtooth", mtof(m - 12));
    vg.connect(o.detune);
    bend.connect(o.detune);
    o.connect(gain(0.045)).connect(choirIn);
    return o;
  });
  const gateF = filter("bandpass", 1200, 0.8);
  const gate = gain(0);
  gateF.connect(gate).connect(pump);
  const gatev = first.chord.map((m) => supersaw(gateF, m - 12, 0.014, mods));
  const dl = new DelayNode(ctx, { maxDelayTime: 2, delayTime: STEP * 3 });
  const dr = new DelayNode(ctx, { maxDelayTime: 2, delayTime: STEP * 2 });
  const pl = new StereoPannerNode(ctx, { pan: -0.9 });
  const pr = new StereoPannerNode(ctx, { pan: 0.9 });
  dl.connect(gain(0.45)).connect(dr).connect(gain(0.4)).connect(dl);
  dl.connect(pl);
  dr.connect(pr);
  for (const p of [pl, pr]) {
    p.connect(out);
    p.connect(hall);
  }
  const bellF = filter("lowpass", 500);
  const bell = gain(0.9);
  bellF.connect(bell);
  for (const to of [out, dl, hall]) bell.connect(to);
  const acidF = filter("lowpass", 200, 18);
  const ag = gain(0.11);
  acidF.connect(kit.shaper(4)).connect(ag);
  ag.connect(pump);
  ag.connect(dl);
  const ao = osc("sawtooth", mtof(46));
  const ae = gain(0);
  bend.connect(ao.detune);
  ao.connect(ae).connect(acidF);
  const bassF = filter("lowpass", 420, 4);
  bassF.connect(pump);
  const leadF = filter("lowpass", 2400);
  const lead = gain(0);
  leadF.connect(lead);
  lead.connect(pump);
  lead.connect(dl);
  const leadv = supersaw(leadF, 70, 0.018, [bend, vg]);
  const breathe = didge ? createDidge(ctx, didge, kit.shaper, pump, nodes) : null;
  const subBus = gain(SUB);
  subBus.connect(filter("lowpass", 220, 0.7)).connect(out);
  const keysF = filter("lowpass", 1900, 0.5);
  const keysOut = gain(0.9);
  keysF.connect(keysOut);
  keysOut.connect(pump);
  keysOut.connect(gain(0.5)).connect(hall);
  return {
    voices,
    master,
    out,
    hall,
    bend,
    pump,
    drums,
    padF,
    pad,
    choirIn,
    choir,
    gate,
    gatev,
    dl,
    bellF,
    bell,
    acidF,
    ao,
    ae,
    bassF,
    lead,
    leadv,
    subBus,
    keysF,
    keysOut,
    breathe,
  };
}

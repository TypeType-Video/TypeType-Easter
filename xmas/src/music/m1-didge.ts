import { mtof } from "./m1-kit";
import { STEP, type Step } from "./m1-score";

const PITCH = 72.1;

export function createDidge(
  ctx: AudioContext,
  buffer: AudioBuffer,
  shaper: (amount: number) => WaveShaperNode,
  out: AudioNode,
  nodes: AudioScheduledSourceNode[],
): (s: Step, t: number) => void {
  const source = new AudioBufferSourceNode(ctx, { buffer, loop: true });
  const mouth = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 260, Q: 6 });
  const grit = new GainNode(ctx, { gain: 0 });
  const breath = new GainNode(ctx, { gain: 0 });
  source.connect(mouth);
  mouth.connect(breath);
  mouth.connect(shaper(6)).connect(grit).connect(breath);
  breath.connect(new GainNode(ctx, { gain: 0.9 })).connect(out);
  source.start();
  nodes.push(source);
  return (s, t) => {
    source.playbackRate.setTargetAtTime(mtof(s.root + s.tr - 12) / PITCH, t, 0.02);
    grit.gain.setTargetAtTime(s.growl ? 0.5 : 0, t, 0.02);
    if (s.didge === null) return;
    if (s.didge === 0) {
      breath.gain.setTargetAtTime(0, t, 0.05);
      return;
    }
    breath.gain.setTargetAtTime(s.didge, t, 0.008);
    breath.gain.setTargetAtTime(s.didge * 0.35, t + STEP * 0.5, 0.05);
    mouth.frequency.setTargetAtTime(300 + 900 * s.didge, t, 0.01);
    mouth.frequency.setTargetAtTime(260, t + STEP * 0.3, 0.07);
  };
}

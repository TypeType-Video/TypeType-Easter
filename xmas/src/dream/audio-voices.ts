import { indices } from "../core/range";

export function makeVoices(ac: AudioContext, dry: GainNode, hall: ConvolverNode) {
  const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const nd = nb.getChannelData(0);
  for (const i of indices(0, nd.length)) {
    const t = i / ac.sampleRate;
    nd[i] = (Math.random() * 2 - 1) * (0.35 + 0.65 * Math.sin(t * Math.PI * 9) ** 2);
  }
  const hiss = (
    delay: number,
    long: number,
    f0: number,
    f1: number,
    v: number,
    q: number,
  ): void => {
    const t = ac.currentTime + 0.01 + delay;
    const s = ac.createBufferSource();
    const f = ac.createBiquadFilter();
    const g = ac.createGain();
    s.buffer = nb;
    s.loop = true;
    f.type = "bandpass";
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + long);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + long * 0.12);
    g.gain.exponentialRampToValueAtTime(0.0005, t + long);
    s.connect(f).connect(g).connect(dry);
    g.connect(hall);
    s.start(t, Math.random());
    s.stop(t + long + 0.05);
  };
  const blip = (delay: number, f: number, v: number, to: AudioNode): void => {
    const t = ac.currentTime + 0.01 + delay;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.07);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0004, t + 0.1);
    o.connect(g).connect(to);
    if (to === hall) g.connect(dry);
    o.start(t);
    o.stop(t + 0.12);
  };
  const thud = (
    delay: number,
    f0: number,
    f1: number,
    glide: number,
    long: number,
    v: number,
  ): void => {
    const t = ac.currentTime + 0.01 + delay;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + glide);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0005, t + long);
    o.connect(g);
    g.connect(dry);
    g.connect(hall);
    o.start(t);
    o.stop(t + long + 0.05);
  };
  return { hiss, blip, thud };
}

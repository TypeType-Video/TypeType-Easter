import { indices } from "../core/range";

const HUM = 0.011;
const HISS = 0.01;

export function makeTvSounds(ac: AudioContext, dry: AudioNode, hall: AudioNode) {
  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const grains = noise.getChannelData(0);
  for (const i of indices(0, grains.length)) grains[i] = Math.random() * 2 - 1;

  const out = ac.createGain();
  out.connect(dry);
  out.connect(hall);
  const hum = ac.createGain();
  const hiss = ac.createGain();
  hum.gain.value = 0;
  hiss.gain.value = 0;
  for (const [f, v] of [
    [100, 1],
    [200, 0.35],
    [300, 0.12],
  ] as const) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.value = f;
    g.gain.value = v;
    o.connect(g).connect(hum);
    o.start();
  }
  const air = ac.createBufferSource();
  const soft = ac.createBiquadFilter();
  air.buffer = noise;
  air.loop = true;
  soft.type = "bandpass";
  soft.frequency.value = 1500;
  soft.Q.value = 0.5;
  air.connect(soft).connect(hiss);
  air.start();
  hum.connect(dry);
  hiss.connect(out);

  const glide = (from: number, to: number, long: number, v: number, wait = 0): void => {
    const t = ac.currentTime + 0.01 + wait;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + Math.min(0.02, long * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0004, t + long);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + long + 0.02);
  };
  const tick = (f: number, long: number, v: number, wait = 0): void => {
    const t = ac.currentTime + 0.01 + wait;
    const s = ac.createBufferSource();
    const b = ac.createBiquadFilter();
    const g = ac.createGain();
    s.buffer = noise;
    b.type = "bandpass";
    b.frequency.value = f;
    b.Q.value = 1.4;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0004, t + long);
    s.connect(b).connect(g).connect(out);
    s.start(t, Math.random() * 0.5);
    s.stop(t + long + 0.02);
  };
  return {
    knock(v: number): void {
      tick(900, 0.05, v);
      glide(170, 85, 0.12, v);
    },
    turnKnob(): void {
      tick(1300, 0.028, 0.15);
      glide(210, 120, 0.07, 0.1);
      tick(800, 0.04, 0.11, 0.07);
    },
    wakeTube(): void {
      tick(1000, 0.04, 0.16);
      glide(58, 96, 0.7, 0.16, 0.03);
      glide(190, 420, 0.6, 0.02, 0.1);
    },
    killTube(): void {
      tick(900, 0.05, 0.2);
      glide(130, 42, 0.5, 0.18);
      glide(760, 90, 0.75, 0.03, 0.04);
    },
    tubeHum(v: number): void {
      const now = ac.currentTime;
      hum.gain.setTargetAtTime(v > 0 ? HUM : 0, now, 0.15);
      hiss.gain.setTargetAtTime(HISS * Math.max(0, v - 0.2), now, 0.05);
    },
  };
}

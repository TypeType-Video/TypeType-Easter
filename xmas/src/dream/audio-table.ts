import { indices } from "../core/range";

type Say = { pitch: number; loud: number; pan: number };

export function makeTable(ac: AudioContext, dry: GainNode, hall: ConvolverNode) {
  const out = (pan: number): StereoPannerNode => {
    const p = ac.createStereoPanner();
    p.pan.value = Math.max(-0.8, Math.min(0.8, pan));
    p.connect(dry);
    p.connect(hall);
    return p;
  };
  const mwah = (to: AudioNode, at: number, long: number, f: number, fall: number, v: number) => {
    const voice = ac.createOscillator();
    const env = ac.createGain();
    const soft = ac.createBiquadFilter();
    voice.type = "sawtooth";
    voice.frequency.setValueAtTime(f, at);
    voice.frequency.linearRampToValueAtTime(f * fall, at + long);
    soft.type = "lowpass";
    soft.frequency.value = 1500;
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(v, at + long * 0.3);
    env.gain.linearRampToValueAtTime(v * 0.7, at + long * 0.65);
    env.gain.linearRampToValueAtTime(0, at + long);
    for (const [low, high, q] of [
      [290, 680, 4],
      [820, 1250, 7],
    ] as const) {
      const mouth = ac.createBiquadFilter();
      mouth.type = "bandpass";
      mouth.Q.value = q;
      mouth.frequency.setValueAtTime(low, at);
      mouth.frequency.linearRampToValueAtTime(high, at + long * 0.45);
      mouth.frequency.linearRampToValueAtTime(low * 1.1, at + long);
      voice.connect(mouth).connect(env);
    }
    env.connect(soft).connect(to);
    voice.start(at);
    voice.stop(at + long + 0.05);
  };
  return {
    murmur({ pitch, loud, pan }: Say): void {
      const to = out(pan);
      const live = { at: ac.currentTime + 0.02 };
      for (const i of indices(0, 3 + Math.random() * 4)) {
        const long = 0.16 + Math.random() * 0.16;
        const f = pitch * (1.12 - i * 0.035 + Math.random() * 0.14);
        mwah(to, live.at, long, f, 0.86 + Math.random() * 0.24, loud);
        live.at += long * (0.95 + Math.random() * 0.3);
      }
    },
    chuckle({ pitch, loud, pan }: Say): void {
      const to = out(pan);
      for (const i of indices(0, 7))
        mwah(to, ac.currentTime + 0.02 + i * 0.185, 0.13, pitch * (1.5 - i * 0.07), 0.82, loud);
    },
    gasp({ pitch, loud, pan }: Say): void {
      mwah(out(pan), ac.currentTime + 0.02, 0.75, pitch * 1.25, 1.5, loud);
    },
    yelp({ pitch, loud, pan }: Say, open: number): void {
      const hand = ac.createBiquadFilter();
      const at = ac.currentTime + 0.02;
      hand.type = "lowpass";
      hand.frequency.setValueAtTime(3200, at);
      hand.frequency.setValueAtTime(3200, at + open - 0.04);
      hand.frequency.exponentialRampToValueAtTime(330, at + open + 0.05);
      hand.connect(out(pan));
      mwah(hand, at, open + 0.06, pitch * 2.1, 1.22, loud);
      mwah(hand, at + open, 0.5, pitch * 2.35, 0.8, loud * 1.1);
      mwah(hand, at + open + 0.62, 0.22, pitch * 1.9, 0.9, loud * 0.6);
    },
    clink({ loud, pan }: Say): void {
      const to = out(pan);
      const at = ac.currentTime + 0.01;
      for (const [f, v, long] of [
        [1174, 1, 1.9],
        [1182, 0.7, 1.7],
        [2790, 0.5, 1.1],
        [4410, 0.28, 0.6],
        [6320, 0.12, 0.3],
      ] as const) {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(loud * v, at + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0003, at + long);
        o.connect(g).connect(to);
        o.start(at);
        o.stop(at + long + 0.05);
      }
    },
  };
}

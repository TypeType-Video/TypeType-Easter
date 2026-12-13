import { indices } from "../core/range";

export function openRoar(ac: AudioContext, br: AudioBuffer, dry: GainNode, hall: ConvolverNode) {
  const roarS = ac.createBufferSource();
  const roarF = ac.createBiquadFilter();
  const roarG = ac.createGain();
  roarS.buffer = br;
  roarS.loop = true;
  roarS.loopEnd = 7;
  roarF.type = "lowpass";
  roarF.Q.value = 0.9;
  roarF.frequency.value = 200;
  roarG.gain.value = 0;
  roarS.connect(roarF).connect(roarG);
  roarG.connect(dry);
  roarG.connect(hall);
  roarS.start();
  return { roarG, roarF };
}
export function openSea(ac: AudioContext, dry: GainNode) {
  const under = ac.createBiquadFilter();
  const sea = ac.createBufferSource();
  const seaF = ac.createBiquadFilter();
  const seaG = ac.createGain();
  const lfo = ac.createOscillator();
  const lfoG = ac.createGain();
  const br = ac.createBuffer(2, ac.sampleRate * 8, ac.sampleRate);
  under.type = "lowpass";
  under.frequency.value = 900;
  under.connect(dry);
  for (const c of indices(0, 2)) {
    const d = br.getChannelData(c);
    const live = { s: 0 };
    for (const i of indices(0, d.length)) {
      live.s = live.s * 0.997 + (Math.random() * 2 - 1) * 0.05;
      d[i] = live.s;
    }
    const n = ac.sampleRate;
    for (const i of indices(0, n)) {
      const k = i / n;
      d[i] = (d[i] ?? 0) * Math.sqrt(k) + (d[d.length - n + i] ?? 0) * Math.sqrt(1 - k);
    }
  }
  sea.buffer = br;
  sea.loop = true;
  sea.loopEnd = 7;
  seaF.type = "lowpass";
  seaF.frequency.value = 210;
  seaG.gain.value = 0;
  lfo.frequency.value = 0.11;
  lfoG.gain.value = 80;
  lfo.connect(lfoG).connect(seaF.frequency);
  sea.connect(seaF).connect(seaG).connect(dry);
  sea.start();
  lfo.start();
  return { br, under, seaG };
}
export function makeHall(ac: AudioContext, dry: GainNode) {
  const hall = ac.createConvolver();
  const ir = ac.createBuffer(2, ac.sampleRate * 3, ac.sampleRate);
  for (const c of indices(0, 2)) {
    const d = ir.getChannelData(c);
    const live = { s: 0 };
    for (const i of indices(0, d.length)) {
      const t = i / ac.sampleRate;
      live.s +=
        ((Math.random() * 2 - 1) * Math.exp(-t * 2.2) - live.s) * (0.5 * Math.exp(-t * 1.2) + 0.06);
      d[i] = live.s;
    }
  }
  hall.buffer = ir;
  const wet = ac.createGain();
  wet.gain.value = 0.5;
  hall.connect(wet).connect(dry);
  return hall;
}

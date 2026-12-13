import { indices } from "../core/range";

const SECONDS = 2;
const GRAIN = 0.0016;
const LEVEL = 0.26;
const FULL = 0.55;
const TOUCH = 0.05;

function waxNoise(ac: AudioContext): AudioBuffer {
  const buffer = ac.createBuffer(1, ac.sampleRate * SECONDS, ac.sampleRate);
  const data = buffer.getChannelData(0);
  const live = { left: 0, bite: 0, held: 0 };
  for (const i of indices(0, data.length)) {
    if (live.left <= 0) {
      live.left = ac.sampleRate * GRAIN * (0.4 + Math.random() * 1.8);
      live.bite = Math.random() < 0.22 ? 1 : 0.25 + Math.random() * 0.4;
    }
    live.left -= 1;
    live.held += (live.bite - live.held) * 0.08;
    data[i] = (Math.random() * 2 - 1) * live.held;
  }
  return buffer;
}

export function makeWax(ac: AudioContext, dry: AudioNode, hall: AudioNode) {
  const source = ac.createBufferSource();
  const high = ac.createBiquadFilter();
  const body = ac.createBiquadFilter();
  const low = ac.createGain();
  const rub = ac.createGain();
  const room = ac.createGain();
  source.buffer = waxNoise(ac);
  source.loop = true;
  high.type = "bandpass";
  high.Q.value = 0.8;
  high.frequency.value = 2200;
  body.type = "bandpass";
  body.Q.value = 1.6;
  body.frequency.value = 420;
  low.gain.value = 0.9;
  rub.gain.value = 0;
  room.gain.value = 0.35;
  source.connect(high).connect(rub);
  source.connect(body).connect(low).connect(rub);
  rub.connect(dry);
  rub.connect(room).connect(hall);
  source.start();
  const pen: { at: readonly [number, number] | null } = { at: null };
  const touch = (): void => {
    const now = ac.currentTime;
    const knock = ac.createOscillator();
    const gain = ac.createGain();
    knock.frequency.setValueAtTime(260, now);
    knock.frequency.exponentialRampToValueAtTime(120, now + 0.03);
    gain.gain.setValueAtTime(TOUCH, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.07);
    knock.connect(gain).connect(dry);
    gain.connect(hall);
    knock.start(now);
    knock.stop(now + 0.08);
  };
  return {
    rub(x: number, y: number, dt: number): void {
      const from = pen.at;
      pen.at = [x, y];
      if (!from) {
        touch();
        return;
      }
      const speed = Math.hypot(x - from[0], y - from[1]) / Math.max(dt, 1e-3);
      const up = (y - from[1]) / Math.max(1e-4, Math.hypot(x - from[0], y - from[1]));
      const now = ac.currentTime;
      const hard = Math.min(1, speed / FULL);
      rub.gain.setTargetAtTime(LEVEL * hard * (0.72 - 0.28 * up), now, 0.018);
      high.frequency.setTargetAtTime(1900 + 900 * up + 500 * hard, now, 0.03);
    },
    lift(): void {
      if (!pen.at) return;
      pen.at = null;
      rub.gain.setTargetAtTime(0, ac.currentTime, 0.022);
    },
  };
}

export const DROP_TAKES = "dream/gouttes";
const SLOT = 0.7;
const LEAD = 0.045;
const LONG = 0.6;
const WATERS = 8;
const SPLATS = 4;
const HEAVY = 0.42;

type Plop = {
  readonly size: number;
  readonly loud: number;
  readonly pan: number;
  readonly deep?: boolean;
};

export function makeDropSounds(
  ac: AudioContext,
  dry: GainNode,
  hall: ConvolverNode,
  takes: AudioBuffer | null,
) {
  const live = { last: -1 };
  const take = (from: number, count: number): number => {
    const next = from + Math.floor(Math.random() * count);
    live.last = next === live.last ? from + ((next - from + 1) % count) : next;
    return live.last;
  };
  const pour = (slot: number, rate: number, loud: number, to: AudioNode): void => {
    const s = ac.createBufferSource();
    const g = ac.createGain();
    s.buffer = takes;
    s.playbackRate.value = rate * (0.92 + Math.random() * 0.16);
    g.gain.value = loud;
    s.connect(g).connect(to);
    s.start(0, slot * SLOT + LEAD, LONG);
  };
  return {
    plop({ size, loud, pan, deep = false }: Plop): void {
      if (loud < 0.002) return;
      const side = ac.createStereoPanner();
      const veil = ac.createBiquadFilter();
      veil.type = "lowpass";
      veil.frequency.value = deep ? 2600 : 14000;
      side.pan.value = Math.max(-0.8, Math.min(0.8, pan));
      veil.connect(side);
      side.connect(dry);
      side.connect(hall);
      const heavy = size > HEAVY;
      pour(take(0, WATERS), 1.05 - 0.45 * Math.min(1, size), loud * (heavy ? 0.6 : 1), veil);
      if (heavy) pour(take(WATERS, SPLATS), 1.25 - 0.35 * size, loud, veil);
    },
  };
}

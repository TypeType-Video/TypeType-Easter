const BPM = 136;
export const STEP = 60 / BPM / 4;

import {
  ACC,
  ACC2,
  ACID,
  ACID2,
  ANSWER,
  CH,
  CH2,
  DUGGA,
  GATE,
  LEAD,
  MEL,
  ROOT,
  ROOT2,
} from "./m1-notes";
import { memoryAt, writtenAt } from "./m1-parts";

export type Step = {
  readonly i: number;
  readonly bar: number;
  readonly written: number;
  readonly pos: number;
  readonly climb: boolean;
  readonly tr: number;
  readonly peak: boolean;
  readonly fall: boolean;
  readonly pause: boolean;
  readonly hush: boolean;
  readonly chord: number[];
  readonly root: number;
  readonly change: boolean;
  readonly kick: boolean;
  readonly bass: number | null;
  readonly hat: boolean;
  readonly hiss: number;
  readonly clap: boolean;
  readonly fill: boolean;
  readonly roll: { hits: number; level: number; freq: number } | null;
  readonly sub: { note: number; steps: number } | null;
  readonly tick: number;
  readonly bell: { note: number; level: number } | null;
  readonly answer: number | null;
  readonly acid: { note: number; accent: boolean; cutoff: number } | null;
  readonly gate: boolean | null;
  readonly lead: number | null;
  readonly leadOn: boolean;
  readonly didge: number | null;
  readonly growl: boolean;
  readonly chips: readonly { note: number; steps: number; level: number }[];
  readonly riser: number;
  readonly drop: boolean;
  readonly keys: readonly { note: number; level: number; long: boolean }[];
  readonly soft: boolean;
};

function pushOf(bar: number): number {
  if (bar < 24) return 0.75;
  if (bar < 32) return 0.6;
  if (bar < 48) return 0.85;
  if (bar < 64) return 0.9;
  if (bar < 72) return 1;
  return 1 - (bar - 72) / 6;
}

function riserAt(bar: number, pos: number): number {
  if (pos !== 0) return 0;
  return bar === 60 ? 64 : 0;
}

export function stepAt(i: number): Step {
  const pos = i % 16;
  const at = Math.floor(i / 16);
  const bar = writtenAt(at);
  const climb = bar >= 48 && bar < 80;
  const tr = bar >= 56 && bar < 80 ? 1 : 0;
  const peak = bar >= 64 && bar < 72;
  const fall = bar >= 72 && bar < 80;
  const pause = bar >= 80;
  const ci = Math.floor(bar / 2) % 4;
  const chord = (climb ? CH2 : CH)[ci] ?? [];
  const root = (climb ? ROOT2 : ROOT)[ci] ?? 46;
  const alone = bar === 30 || bar === 31;
  const hush = alone || (bar === 79 && pos >= 8);
  const memory = memoryAt(bar, pos);
  const on = {
    kick: bar >= 8 && !pause,
    bass: bar >= 16 && !pause,
    hats16: bar >= 16 && !pause && !(fall && bar >= 78),
    acid: bar >= 24 && !pause,
    clap: bar >= 32 && !pause && !(fall && bar >= 76),
    gate: bar >= 32 && bar < 48,
    sub: bar >= 40 && !pause && !(fall && bar >= 76),
  };
  const play = !hush;
  const mel = MEL[(bar % 2) * 16 + pos] ?? -1;
  const k = (bar - 61) * 16 + pos;
  const rolling = play && bar >= 61 && bar < 64 && pos % (bar === 61 ? 2 : 1) === 0;
  const grow = Math.min(1, (bar - 24) / 24);
  const acidBase = peak
    ? 900 + 400 * Math.sin(i / 20)
    : 200 + (climb ? 1500 : 1300) * grow * (0.5 + 0.5 * Math.sin(bar / 3));
  const breath = DUGGA[pos] ?? 0;
  const push = pushOf(bar);
  const accent = ((climb ? ACC2 : ACC)[pos] ?? 0) === 1;
  return {
    i,
    bar: at,
    written: bar,
    pos,
    climb,
    tr,
    peak,
    fall,
    pause,
    hush,
    chord,
    root,
    change: pos === 0 && bar % 2 === 0,
    kick: play && on.kick && pos % 4 === 0,
    bass: play && on.bass && pos % 4 !== 0 ? root + tr : null,
    hat: play && bar >= 8 && pos % 4 === 2,
    hiss: play && on.hats16 && pos % 2 === 1 ? 0.045 : 0,
    clap: play && on.clap && (pos === 4 || pos === 12),
    fill: play && climb && !fall && bar % 8 === 7 && pos >= 12 && bar !== 63,
    roll: rolling
      ? { hits: bar === 63 ? 2 : 1, level: 0.08 + (0.3 * k) / 48, freq: 1200 + k * 25 }
      : null,
    sub:
      play && on.sub && (pos === 0 || pos === 10)
        ? { note: root - 12 + tr + (peak && pos === 10 ? 12 : 0), steps: pos === 0 ? 9 : 6 }
        : null,
    bell:
      play && bar >= 4 && mel > 0 && !fall
        ? { note: mel + tr - (peak ? 12 : 0), level: bar < 8 ? 0.1 : 0.16 }
        : null,
    answer:
      play && climb && !fall && !peak && i % 3 === 0
        ? (ANSWER[Math.floor(i / 3) % 4] ?? 65) + tr
        : null,
    acid:
      play && on.acid
        ? { note: ((climb ? ACID2 : ACID)[pos] ?? 46) - 12 + tr, accent, cutoff: acidBase }
        : null,
    gate: play && on.gate ? (GATE[pos] ?? 0) === 1 : null,
    lead: bar >= 64 && bar < 76 && pos % 8 === 0 ? (LEAD[ci]?.[bar % 2] ?? 70) + tr : null,
    leadOn: bar >= 64 && bar < 76,
    didge:
      !play || bar < 8 || bar >= 78 ? 0 : bar < 16 ? (pos % 4 === 0 ? 0.55 : 0) : breath * push,
    chips: [],
    growl: play && ((peak && breath === 1) || (climb && !fall && bar % 4 === 3 && pos >= 8)),
    riser: play ? riserAt(bar, pos) : 0,
    drop: bar === 80 && pos === 0,
    keys: memory === null ? [] : [{ note: memory, level: 0.2, long: true }],
    tick: 0,
    soft: false,
  };
}

import { ACC2, ACID2, CH, CH2, GATE2, ROOT, ROOT2 } from "./m1-notes";
import type { Step } from "./m1-score";

const FIGHT_KICK = [0, 3, 8, 10];

export function race(k: number, pos: number, tune: number, ci: number): Partial<Step> {
  const chord = CH[ci] ?? [];
  const root = ROOT[ci] ?? 46;
  return {
    chord,
    root,
    kick: pos % 4 === 0,
    bass: pos % 2 === 0 ? root + (pos % 4 === 2 ? 12 : 0) : null,
    hat: pos % 4 === 2,
    hiss: pos % 2 === 1 ? 0.05 : 0,
    clap: k >= 2 && (pos === 4 || pos === 12),
    fill: k % 8 === 7 && pos >= 12,
    bell: tune > 0 ? { note: tune, level: 0.1 } : null,
    answer: pos % 2 === 1 ? (chord[(pos >> 1) % 3] ?? 58) + 12 : null,
    lead: k >= 4 && tune > 0 ? tune : null,
    leadOn: k >= 4,
    didge: pos % 2 === 0 ? (pos % 4 === 0 ? 0.8 : 0.5) : 0,
  };
}

function arcade(k: number, pos: number, chord: readonly number[]): Partial<Step> {
  const climbing = k >= 2 && k % 2 === 0;
  const tone = chord[(pos >> 1) % 3] ?? 58;
  return {
    hat: pos % 2 === 0,
    chips: climbing ? [{ note: tone + 12 + (pos >= 8 ? 12 : 0), steps: 1, level: 0.022 }] : [],
    keys:
      k >= 4 && (pos === 0 || pos === 6 || pos === 12)
        ? chord.map((note) => ({ note: note + 12, level: 0.035, long: false }))
        : [],
  };
}

export function fight(i: number, k: number, pos: number, tune: number, ci: number): Partial<Step> {
  const root = ROOT2[ci] ?? 42;
  const hit = FIGHT_KICK.includes(pos);
  return {
    ...arcade(k, pos, CH2[ci] ?? []),
    climb: true,
    chord: CH2[ci] ?? [],
    root,
    kick: hit,
    hiss: 0.06,
    clap: pos === 4 || pos === 12 || (k % 2 === 1 && pos === 15),
    sub:
      k % 4 === 3 && (pos === 0 || pos === 10)
        ? { note: root - 12 + (pos === 10 ? 12 : 0), steps: pos === 0 ? 9 : 6 }
        : null,
    acid: {
      note: (ACID2[pos] ?? 46) - 12 - (46 - root),
      accent: (ACC2[pos] ?? 0) === 1,
      cutoff: 1600 + 900 * Math.sin(i / 24),
    },
    gate: (GATE2[pos] ?? 0) === 1,
    lead: k >= 4 && tune > 0 ? tune - 12 : null,
    leadOn: k >= 4,
    didge: hit ? 1 : pos % 4 === 2 ? 0.45 : 0,
    growl: k >= 8 && hit,
  };
}

export function duel(
  k: number,
  pos: number,
  tune: number,
  ci: number,
  held: number,
): Partial<Step> {
  const chord = CH2[ci] ?? [];
  const root = ROOT2[ci] ?? 42;
  const rolling = k >= 14;
  const staring = k === 7 && pos >= 8;
  const n = (k - 14) * 16 + pos;
  const stutter = k % 4 === 3 && pos >= 8;
  const chips: { note: number; steps: number; level: number }[] = [];
  if (tune > 0 && !staring) chips.push({ note: tune + 1, steps: stutter ? 1 : held, level: 0.06 });
  if (stutter && tune < 0 && pos % 2 === 1)
    chips.push({ note: (chord[0] ?? 58) + 25, steps: 1, level: 0.03 });
  if (k >= 8 && !rolling)
    chips.push({
      note: (chord[pos % 3] ?? 58) + 13 + (pos % 6 >= 3 ? 12 : 0),
      steps: 1,
      level: 0.025,
    });
  if (pos % (k >= 8 ? 4 : 8) === 0 && !rolling) chips.push({ note: 93, steps: 1, level: 0.018 });
  const hit = pos % 4 === 0 && !rolling && !staring;
  return {
    tr: 1,
    climb: true,
    pause: staring,
    chord,
    root,
    kick: hit,
    bass: rolling || staring ? null : root + 1 - 12 + (pos % 2 === 1 ? 12 : 0),
    hat: pos % 4 === 2 && !staring,
    hiss: pos % 2 === 1 && !staring ? 0.04 : 0,
    clap: !rolling && !staring && (pos === 4 || pos === 12),
    roll: rolling
      ? { hits: k === 15 ? 2 : 1, level: 0.1 + (0.25 * n) / 32, freq: 1200 + n * 30 }
      : null,
    chips,
    didge: rolling ? 0 : staring ? (pos === 8 ? 0.9 : null) : pos % 4 === 0 ? 0.6 : null,
    growl: staring || (k >= 8 && hit && pos === 0),
  };
}

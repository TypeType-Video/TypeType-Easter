import { ACC2, ACID2, GATE2 } from "./m1-notes";
import type { Step } from "./m1-score";

export type Looped = "race" | "fight" | "duel";
type At = { k: number; pos: number; tune: number; chord: readonly number[]; root: number };
type Key = { note: number; level: number; long: boolean };

function stabs(chord: readonly number[], shift: number, level: number, long = false): Key[] {
  return chord.map((m) => ({ note: m - 12 + shift, level, long }));
}

function acidOf(pos: number, root: number, cutoff: number): Step["acid"] {
  return {
    note: (ACID2[pos] ?? 46) - 12 - (46 - root),
    accent: (ACC2[pos] ?? 0) === 1,
    cutoff,
  };
}

function gated(pos: number): boolean {
  return (GATE2[pos] ?? 0) === 1;
}

function line(a: At): boolean {
  return a.pos === 0 && a.k % 2 === 0;
}

function octave(a: At, shift: number): Step["sub"] {
  return a.pos === 0 || a.pos === 10
    ? { note: a.root + shift - 12 + (a.pos === 10 ? 12 : 0), steps: a.pos === 0 ? 9 : 6 }
    : null;
}

function lull(s: Partial<Step>, a: At): Partial<Step> {
  const shift = s.tr ?? 0;
  const rising = a.k === 11;
  return {
    pause: true,
    soft: true,
    kick: false,
    bass: null,
    hat: false,
    hiss: 0,
    clap: false,
    fill: false,
    acid: null,
    gate: null,
    growl: false,
    chips: [],
    bell: null,
    answer: null,
    lead: null,
    leadOn: false,
    tick: s.tick && a.pos % 4 === 0 ? 0.5 : 0,
    didge: line(a) ? 0.45 : 0,
    sub: line(a) ? { note: a.root + shift - 12, steps: 28 } : null,
    keys: [
      ...(line(a) ? stabs(a.chord, shift, 0.08, true) : []),
      ...(a.tune > 0 ? [{ note: a.tune + shift, level: 0.1, long: true }] : []),
    ],
    riser: rising && a.pos === 0 ? 16 : 0,
    roll:
      rising && a.pos >= 8
        ? { hits: 1, level: 0.04 + (0.12 * (a.pos - 8)) / 8, freq: 1000 + a.pos * 40 }
        : null,
  };
}

function race(p: number, a: At): Partial<Step> {
  if (p === 1)
    return {
      lead: null,
      leadOn: false,
      answer: null,
      acid: acidOf(a.pos, a.root, 900 + 400 * Math.sin(a.pos / 3)),
      keys: a.tune > 0 ? [{ note: a.tune - 12, level: 0.11, long: false }] : [],
    };
  return {
    gate: gated(a.pos),
    sub: octave(a, 0),
    fill: a.k % 2 === 1 && a.pos >= 12,
    didge: a.pos % 4 === 0 ? 0.9 : a.pos % 2 === 0 ? 0.5 : 0,
  };
}

function fight(p: number, a: At, s: Partial<Step>): Partial<Step> {
  if (p === 1) {
    return {
      kick: a.pos % 4 === 0,
      hat: a.pos % 4 === 2,
      growl: a.pos === 0,
      didge: a.pos % 4 === 0 ? 0.8 : 0,
      lead: null,
      leadOn: false,
      acid: acidOf(a.pos, a.root, 800 + 500 * Math.sin(a.pos / 4)),
      keys: a.pos % 4 === 2 ? stabs(a.chord, 0, 0.045) : [],
    };
  }
  return {
    lead: a.tune > 0 ? a.tune : null,
    sub: octave(a, 0),
    growl: s.kick === true,
    clap: a.pos === 4 || a.pos === 12 || a.pos === 15,
  };
}

function duel(p: number, a: At, s: Partial<Step>): Partial<Step> {
  const arp = {
    note: (a.chord[a.pos % 3] ?? 58) + 13 + (a.pos % 6 >= 3 ? 12 : 0),
    steps: 1,
    level: 0.025,
  };
  const beep = { note: 93, steps: 1, level: 0.018 };
  const tunes = (s.chips ?? []).filter((c) => c.level >= 0.05);
  if (p === 1) {
    return {
      chips: [
        ...tunes.map((c) => ({ ...c, note: c.note - 12, level: 0.07 })),
        arp,
        ...(a.pos % 4 === 0 ? [beep] : []),
      ],
      bass: a.pos % 4 === 0 ? a.root + 1 - 12 : null,
    };
  }
  return {
    chips: [...tunes, arp, ...(a.pos % 4 === 0 ? [beep] : [])],
    sub: octave(a, 1),
    growl: s.kick === true,
    fill: a.k % 2 === 1 && a.pos >= 12,
  };
}

export function onPass(trial: Looped, pass: number, s: Partial<Step>, a: At): Partial<Step> {
  const p = pass % 4;
  if (p === 0 || a.k < 4 || a.k >= 12 || s.pause) return s;
  const change =
    p === 2
      ? lull(s, a)
      : trial === "race"
        ? race(p, a)
        : trial === "fight"
          ? fight(p, a, s)
          : duel(p, a, s);
  return { ...s, ...change };
}

import { range } from "../core/range";
import { CH, MEL } from "./m1-notes";
import { PARTS } from "./m1-parts";
import { type Looped, onPass } from "./m1-passes";
import { duel, fight, race } from "./m1-reprise-fast";
import { home } from "./m1-reprise-home";
import { type Step, stepAt } from "./m1-score";

export const REPRISES = {
  race: PARTS.end,
  fight: PARTS.end + 16,
  duel: PARTS.end + 32,
  home: PARTS.end + 48,
  end: PARTS.end + 54,
} as const;

const MEL2 = [
  75, -1, -1, 73, -1, 71, -1, 73, -1, 75, -1, -1, 70, -1, -1, -1, 73, -1, 75, -1, 73, -1, 71, -1,
  70, -1, 68, -1, 70, -1, -1, -1,
];

const REPRISE = 88;
const QUIET = {
  climb: false,
  peak: false,
  fall: false,
  pause: false,
  hush: false,
  kick: false,
  bass: null,
  hat: false,
  hiss: 0,
  clap: false,
  fill: false,
  roll: null,
  sub: null,
  tick: 0,
  bell: null,
  answer: null,
  acid: null,
  gate: null,
  lead: null,
  leadOn: false,
  didge: 0,
  growl: false,
  chips: [],
  riser: 0,
  drop: false,
  keys: [],
  soft: false,
} as const;

function tuneOf(k: number, at: number): number {
  return (k % 8 < 4 ? MEL : MEL2)[at] ?? -1;
}

function held(k: number, pos: number): number {
  const from = (k % 2) * 16 + pos + 1;
  const next = range(from, 32).find((at) => tuneOf(k, at) >= 0) ?? 32;
  return next - from + 1;
}

function reprise(i: number, pass: number): Step {
  const pos = i % 16;
  const bar = Math.floor(i / 16);
  const starts = [REPRISES.race, REPRISES.fight, REPRISES.duel, REPRISES.home];
  const start = starts.filter((s) => s <= bar).pop() ?? REPRISES.race;
  const k = bar - start;
  const ci = Math.floor(k / 2) % 4;
  const tune = tuneOf(k, (k % 2) * 16 + pos);
  const base = {
    ...QUIET,
    i,
    bar,
    written: REPRISE,
    pos,
    chord: CH[0] ?? [],
    root: 46,
    change: pos === 0 && k % 2 === 0,
    tr: 0,
    riser: k === 15 && pos === 0 ? 16 : 0,
  };
  const looped: Looped | null =
    start === REPRISES.race
      ? "race"
      : start === REPRISES.fight
        ? "fight"
        : start === REPRISES.duel
          ? "duel"
          : null;
  const style =
    start === REPRISES.race
      ? race(k, pos, tune, ci)
      : start === REPRISES.fight
        ? fight(i, k, pos, tune, ci)
        : start === REPRISES.duel
          ? duel(k, pos, tune, ci, held(k, pos))
          : home(bar >= REPRISES.end, k, pos, tune, ci);
  const step = { ...base, ...style };
  return looped
    ? {
        ...step,
        ...onPass(looped, pass, style, { k, pos, tune, chord: step.chord, root: step.root }),
      }
    : step;
}

export function scoreAt(i: number, pass = 0): Step {
  return Math.floor(i / 16) < REPRISES.race ? stepAt(i) : reprise(i, pass);
}

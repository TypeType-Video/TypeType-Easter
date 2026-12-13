import { range } from "../core/range";
import { DUEL, notesOf, throwerOf } from "./duel-notes";
import type { Figures } from "./figures";
import { hash } from "./hash";
import { type Model, type Sheet, SIZE } from "./thing";
import { at, BAR } from "./time";

type Cue = readonly [number, number];
const AIR = { flight: BAR * 0.75 };
const NEAR = { flight: BAR / 2 };
const LIGHT: readonly Cue[] = [
  [2, 0],
  [3, 0],
  [4, 0],
  [5, 0],
  [5, 8],
  [6, 0],
  [6, 8],
  [7, 0],
  [7, 4],
  [7, 8],
];
const HALVES: readonly (readonly [number, number, 0 | 1])[] = [
  [8, 12, 0],
  [9, 8, 1],
  [10, 0, 0],
  [10, 8, 1],
  [11, 0, 0],
  [11, 8, 0],
];
const FANS: readonly (readonly [number, number, number])[] = [
  [12, 0, 0],
  [12, 8, 1.571],
  [13, 0, 0],
  [13, 8, 1.571],
  [14, 0, 0.785],
  [14, 8, -0.785],
  [15, 0, 0],
];
const LEFT: readonly Model[] = ["tray", "bottle", "monitor", "bed", "ball", "drip", "lamp", "ball"];
const SIDES: readonly number[] = [
  Math.PI,
  0,
  Math.PI - 0.5,
  0.5,
  Math.PI + 0.45,
  -0.45,
  0,
  Math.PI,
];

export function playLight({ one }: Figures): void {
  for (const [bar, step] of LIGHT) one(bar, step);
}

export function playLamp({ half, fan, one, blade }: Figures): void {
  for (const [bar, step, arm] of HALVES) half(bar, step, arm, AIR);
  for (const [bar, step, angle] of FANS) fan(bar, step, angle, AIR);
  one(15, 8, { model: "bed", half: 1.5, angle: 0, ...AIR });
  for (const n of range(0, 15))
    blade(16 + Math.floor(n / 4), (n % 4) * 4, 1.571 + (n < 8 ? n : 16 - n) * 0.785, AIR);
}

export function playThroat(sheet: Sheet): void {
  for (const bar of range(20, 32))
    for (const step of bar < 24 ? [10] : bar % 2 || bar > 27 ? [2, 10] : [10]) {
      const n = bar * 2 + (step > 5 ? 1 : 0);
      const angle = n * 1.55 + hash(n) * 0.5;
      const off = bar < 24 ? 0.9 : 1.15;
      sheet.add({
        kind: "fold",
        pass: at(bar, step),
        x: Math.cos(angle) * off,
        y: Math.sin(angle) * off,
        r: 2.3,
        flight: BAR * 3,
      });
    }
}

function curtain({ volley }: Figures, bar: number, steps: readonly number[], turn: number): void {
  const side = turn % 4 < 2 ? 1 : -1;
  steps.forEach((step, j) => {
    const x = side * (-2.4 + (j * 3.5) / Math.max(1, steps.length - 1));
    const tight = steps.length > 4 && j % 2 === 1;
    const rows = tight ? [0.9, -0.9] : [0, 1.75, -1.75];
    volley(
      bar,
      step + 8,
      rows.map((y) => [x, y]),
      NEAR,
    );
  });
}

export function playDuel(figures: Figures): void {
  DUEL.forEach(([bar, text, who], turn) => {
    for (const from of [0, 8]) {
      const steps = notesOf(text)
        .map((note) => note.step)
        .filter((step) => step >= from && step < from + 8);
      if (throwerOf(who, from) === 0) curtain(figures, bar, steps, turn);
      else for (const step of steps) figures.one(bar, step + 8, { who: 1, r: 0.28, ...NEAR });
    }
  });
  figures.half(43, 8, 0, NEAR);
  figures.half(43, 14, 1, NEAR);
}

export function playHeart(sheet: Sheet): void {
  for (const bar of range(44, 52))
    for (const step of bar < 46 ? [8] : [0, 8]) {
      const n = bar * 2 + step / 8;
      const model = LEFT[n % 8] ?? "ball";
      const line = sheet.line();
      const angle = hash(n) * 3.1;
      for (const k of model === "bed" || bar < 46 ? [0] : [0, 1, -1])
        sheet.add({
          kind: "hang",
          pass: at(bar, step),
          model,
          r: SIZE[model],
          half: model === "bed" ? 1.5 : 0,
          angle,
          dx: Math.cos(angle) * 2.05 * k,
          dy: Math.sin(angle) * 2.05 * k,
          line,
          flight: BAR * 5,
          aimed: true,
        });
    }
}

export function playPincers(sheet: Sheet, { one }: Figures): void {
  for (const bar of range(52, 64)) {
    const i = bar - 52;
    const both = bar > 59;
    const tilt = i % 2 ? 0.4 : -0.4;
    for (const angle of both ? [Math.PI + tilt, -tilt] : [SIDES[i % 8] ?? 0])
      sheet.add({ kind: "hand", pass: at(bar, 8), angle, half: 0, r: 0.42, flight: BAR * 2 });
    if (!both) one(bar, 0, AIR);
  }
}

export function playEnd({ ring, core }: Figures): void {
  ring(64, 8, NEAR);
  core(65, 0, NEAR);
  ring(65, 8, NEAR);
  core(66, 0, NEAR);
  ring(66, 8, NEAR);
}

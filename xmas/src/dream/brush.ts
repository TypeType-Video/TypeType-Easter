import { boat, cat, fish } from "./drawn-beasts";
import { butterfly, daisy, heart, rainbow, star, sun, tulip } from "./drawn-garden";
import { house } from "./drawn-home";
import { family } from "./drawn-people";
import { fir, gift, snowman } from "./drawn-winter";
import { INK } from "./ink";
import { type Pen, pen, tooth } from "./pen";

export const CELLS = [
  "sun",
  "daisy",
  "tulip",
  "violet",
  "house",
  "family",
  "fir",
  "cat",
  "rainbow",
  "boat",
  "fish",
  "star",
  "snowman",
  "gift",
  "butterfly",
  "heart",
] as const;
export type Cell = (typeof CELLS)[number];
const DRAW: Record<Cell, (p: Pen) => void> = {
  sun,
  daisy: daisy(INK.pink, INK.yellow, 7),
  tulip: tulip(INK.red),
  violet: daisy(INK.purple, INK.orange, 6),
  house,
  family,
  fir,
  cat,
  rainbow,
  boat,
  fish: fish(INK.sky, INK.blue),
  star,
  snowman,
  gift,
  butterfly,
  heart,
};

function paint(draw: (p: Pen) => void, size: number, seed: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  if (!g) return c;
  draw(pen(g, size / 2, size / 2, size * 0.39, seed));
  tooth(g, 0, 0, size, size);
  return c;
}

export function drawing(cell: Cell, size: number, seed = 5): HTMLCanvasElement {
  return paint(DRAW[cell], size, seed);
}

export function sheet(draws: readonly ((p: Pen) => void)[], cell: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = cell * 4;
  c.height = cell * 4;
  const g = c.getContext("2d");
  if (!g) return c;
  draws.forEach((draw, i) => {
    g.drawImage(paint(draw, cell, 40 + i), (i % 4) * cell, Math.floor(i / 4) * cell);
  });
  return c;
}

export function atlas(cell: number): HTMLCanvasElement {
  return sheet(
    CELLS.map((name) => DRAW[name]),
    cell,
  );
}

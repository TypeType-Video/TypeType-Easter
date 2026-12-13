import type { Random } from "../core/random";
import { indices } from "../core/range";
import type { Work } from "../core/slices";

export const SIZE = 512;
export const ROWS = 16;
const WRAP = SIZE - 1;

export function lattice(random: Random, cells: number): Float32Array {
  const grid = new Float32Array(cells * cells);
  for (const i of indices(0, grid.length)) grid[i] = random();
  return grid;
}

function cell(grid: Float32Array, cells: number, a: number, b: number): number {
  return grid[(((b % cells) + cells) % cells) * cells + (((a % cells) + cells) % cells)] ?? 0;
}

export function noise(grid: Float32Array, cells: number, x: number, y: number): number {
  const fx = x * cells;
  const fy = y * cells;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const tx = fx - ix;
  const ty = fy - iy;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const a = cell(grid, cells, ix, iy);
  const b = cell(grid, cells, ix, iy + 1);
  const top = a + (cell(grid, cells, ix + 1, iy) - a) * sx;
  const bottom = b + (cell(grid, cells, ix + 1, iy + 1) - b) * sx;
  return top + (bottom - top) * sy;
}

export function* vessels(random: Random, field: Float32Array): Work<void> {
  const grow = (
    x: number,
    y: number,
    angle: number,
    width: number,
    length: number,
    depth: number,
  ): void => {
    const state = { px: x, py: y, heading: angle };
    for (const _ of indices(0, length)) {
      state.heading += (random() - 0.5) * 0.5;
      state.px += Math.cos(state.heading);
      state.py += Math.sin(state.heading);
      const reach = Math.ceil(width);
      for (const row of indices(0, reach * 2 + 1)) {
        const oy = row - reach;
        for (const column of indices(0, reach * 2 + 1)) {
          const ox = column - reach;
          const d = Math.hypot(ox, oy) / Math.max(0.6, width);
          if (d > 1) continue;
          const ix = (((Math.round(state.px) + ox) % SIZE) + SIZE) % SIZE;
          const iy = (((Math.round(state.py) + oy) % SIZE) + SIZE) % SIZE;
          const k = iy * SIZE + ix;
          field[k] = Math.max(field[k] ?? 0, (1 - d * d) * (0.35 + 0.65 * (width / 2.4)));
        }
      }
      if (depth > 0 && random() < 0.018)
        grow(
          state.px,
          state.py,
          state.heading + (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.7),
          width * 0.62,
          length * 0.55,
          depth - 1,
        );
    }
  };
  for (const _ of indices(0, 6)) {
    yield;
    grow(
      random() * SIZE,
      random() * SIZE,
      Math.PI / 2 + (random() - 0.5) * 0.8,
      2.2 + random() * 1.2,
      180 + random() * 160,
      2,
    );
  }
  const blurred = new Float32Array(field.length);
  for (const pass of indices(0, 3)) {
    const level = pass % 2 === 0;
    for (const y of indices(0, SIZE)) {
      if (y % ROWS === 0) yield;
      for (const x of indices(0, SIZE)) {
        const at = (o: number): number =>
          field[level ? y * SIZE + ((x + o) & WRAP) : ((y + o) & WRAP) * SIZE + x] ?? 0;
        blurred[y * SIZE + x] = (at(-2) + at(-1) + at(0) + at(1) + at(2)) / 5;
      }
    }
    field.set(blurred);
  }
}

export function bursts(random: Random, vessel: Float32Array, out: Float32Array): void {
  const edge = lattice(random, 64);
  for (const _ of indices(0, 7)) {
    const held = { at: -1 };
    for (const _ of indices(0, 400)) {
      const k = Math.floor(random() * SIZE * SIZE);
      if ((vessel[k] ?? 0) <= 0.4) continue;
      held.at = k;
      break;
    }
    if (held.at < 0) continue;
    const cx = held.at % SIZE;
    const cy = Math.floor(held.at / SIZE);
    const radius = 12 + random() * 22;
    const reach = Math.ceil(radius * 1.5);
    for (const row of indices(0, reach * 2 + 1)) {
      const oy = row - reach;
      for (const column of indices(0, reach * 2 + 1)) {
        const ox = column - reach;
        const ix = (((cx + ox) % SIZE) + SIZE) % SIZE;
        const iy = (((cy + oy) % SIZE) + SIZE) % SIZE;
        const ragged = radius * (0.65 + 0.7 * noise(edge, 64, ix / SIZE, iy / SIZE));
        const d = Math.hypot(ox, oy) / ragged;
        if (d >= 1) continue;
        const k = iy * SIZE + ix;
        out[k] = Math.max(
          out[k] ?? 0,
          (1 - d) ** 0.6 * (0.55 + 0.45 * noise(edge, 64, ix / SIZE + 0.5, iy / SIZE)),
        );
      }
    }
    for (const _ of indices(0, 40)) {
      const a = random() * Math.PI * 2;
      const r = radius * (1 + random() * 2.2);
      const k =
        ((((cy + Math.round(Math.sin(a) * r)) % SIZE) + SIZE) % SIZE) * SIZE +
        ((((cx + Math.round(Math.cos(a) * r)) % SIZE) + SIZE) % SIZE);
      out[k] = Math.max(out[k] ?? 0, 0.35 + 0.35 * random());
    }
  }
}

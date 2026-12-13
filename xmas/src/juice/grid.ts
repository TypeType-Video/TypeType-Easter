import { clamp } from "../core/ease";
import { indices } from "../core/range";

export const ACROSS = 72;
export const ALONG = 112;
const VISCOSITY = 1.15;
const PULL = 1.5;
const DRAG = 0.35;
const TALL = 0.34;
const THINNEST = 0.12;

export type Grid = {
  readonly high: Float32Array;
  readonly rise: Float32Array;
  readonly carriedX: Float32Array;
  readonly carriedZ: Float32Array;
  readonly left: Float32Array;
  readonly width: Float32Array;
  readonly near: number;
  readonly long: number;
};

export function createGrid(near: number, long: number): Grid {
  const cells = ACROSS * ALONG;
  return {
    high: new Float32Array(cells),
    rise: new Float32Array(cells),
    carriedX: new Float32Array(cells),
    carriedZ: new Float32Array(cells),
    left: new Float32Array(ALONG),
    width: new Float32Array(ALONG).fill(1),
    near,
    long,
  };
}

const ratio = new Float32Array(Math.max(ACROSS, ALONG));
const rhs = new Float32Array(ACROSS * ALONG);

function sweepAcross(from: number, a: number): void {
  const live = { c: 0, v: 0 };
  for (const i of indices(0, ACROSS)) {
    const m = 1 / (1 + (i === 0 || i === ACROSS - 1 ? a : 2 * a) - a * live.c);
    live.v = ((rhs[from + i] ?? 0) + a * live.v) * m;
    live.c = a * m;
    ratio[i] = live.c;
    rhs[from + i] = live.v;
  }
  for (const back of indices(2, ACROSS + 1)) {
    const i = ACROSS - back;
    live.v = (rhs[from + i] ?? 0) + (ratio[i] ?? 0) * live.v;
    rhs[from + i] = live.v;
  }
}

function sweepAlong(a: number): void {
  const live = { c: 0 };
  for (const j of indices(0, ALONG)) {
    const m = 1 / (1 + (j === 0 || j === ALONG - 1 ? a : 2 * a) - a * live.c);
    live.c = a * m;
    ratio[j] = live.c;
    const fed = j === 0 ? 0 : a;
    for (const k of indices(j * ACROSS, (j + 1) * ACROSS))
      rhs[k] = ((rhs[k] ?? 0) + fed * (rhs[k - ACROSS] ?? 0)) * m;
  }
  for (const back of indices(2, ALONG + 1)) {
    const j = ALONG - back;
    const c = ratio[j] ?? 0;
    for (const k of indices(j * ACROSS, (j + 1) * ACROSS))
      rhs[k] = (rhs[k] ?? 0) + c * (rhs[k + ACROSS] ?? 0);
  }
}

export function flow(grid: Grid, dt: number): void {
  const { high, rise, width } = grid;
  const dz = grid.long / ALONG;
  const calm = 1 / (1 + DRAG * dt);
  for (const j of indices(0, ALONG)) {
    const dx = Math.max(THINNEST, width[j] ?? 1) / ACROSS;
    const up = j === 0 ? 0 : -ACROSS;
    const down = j === ALONG - 1 ? 0 : ACROSS;
    for (const i of indices(0, ACROSS)) {
      const k = j * ACROSS + i;
      const h = high[k] ?? 0;
      const l = high[i === 0 ? k : k - 1] ?? 0;
      const r = high[i === ACROSS - 1 ? k : k + 1] ?? 0;
      const bend =
        (l + r - 2 * h) / (dx * dx) +
        ((high[k + up] ?? 0) + (high[k + down] ?? 0) - 2 * h) / (dz * dz);
      rhs[k] = ((rise[k] ?? 0) + dt * PULL * bend) * calm;
    }
    sweepAcross(j * ACROSS, (dt * (VISCOSITY + PULL * dt)) / (dx * dx));
  }
  sweepAlong((dt * (VISCOSITY + PULL * dt)) / (dz * dz));
  const total = { high: 0, area: 0 };
  for (const j of indices(0, ALONG)) {
    const w = width[j] ?? 1;
    for (const i of indices(0, ACROSS)) {
      const k = j * ACROSS + i;
      rise[k] = rhs[k] ?? 0;
      total.high += (high[k] ?? 0) * w;
      total.area += w;
    }
  }
  const excess = (total.high / Math.max(1e-3, total.area)) * Math.min(1, 1.5 * dt);
  for (const k of indices(0, high.length))
    high[k] = clamp((high[k] ?? 0) + dt * (rise[k] ?? 0) - excess, -TALL, TALL);
}

export function around(
  grid: Grid,
  x: number,
  z: number,
  reach: number,
  act: (k: number, dx: number, dz: number) => void,
): void {
  const dz = grid.long / ALONG;
  const row = (grid.near - z) / dz - 0.5;
  for (const j of indices(
    clamp(Math.floor(row - reach / dz), 0, ALONG),
    clamp(Math.ceil(row + reach / dz) + 1, 0, ALONG),
  )) {
    const dx = (grid.width[j] ?? 1) / ACROSS;
    if (dx * ACROSS < THINNEST) continue;
    const left = grid.left[j] ?? 0;
    const at = (x - left) / dx - 0.5;
    const offZ = (row - j) * dz;
    for (const i of indices(
      clamp(Math.floor(at - reach / dx), 0, ACROSS),
      clamp(Math.ceil(at + reach / dx) + 1, 0, ACROSS),
    ))
      act(j * ACROSS + i, (i - at) * dx, offZ);
  }
}

function sample(field: Float32Array, i: number, j: number): number {
  const ci = clamp(i, 0, ACROSS - 1.001);
  const cj = clamp(j, 0, ALONG - 1.001);
  const k = Math.floor(cj) * ACROSS + Math.floor(ci);
  const fi = ci - Math.floor(ci);
  const fj = cj - Math.floor(cj);
  const near = (field[k] ?? 0) * (1 - fi) + (field[k + 1] ?? 0) * fi;
  const far = (field[k + ACROSS] ?? 0) * (1 - fi) + (field[k + ACROSS + 1] ?? 0) * fi;
  return near * (1 - fj) + far * fj;
}

export function heightAt(grid: Grid, x: number, z: number): number {
  const j = ((grid.near - z) / grid.long) * ALONG - 0.5;
  const row = clamp(Math.round(j), 0, ALONG - 1);
  const w = Math.max(THINNEST, grid.width[row] ?? 1);
  return sample(grid.high, ((x - (grid.left[row] ?? 0)) / w) * ACROSS - 0.5, j);
}

export function drag(
  grid: Grid,
  x: number,
  z: number,
  goneX: number,
  goneZ: number,
  size: number,
): void {
  const dz = grid.long / ALONG;
  const fresh: [number, number, number][] = [];
  around(grid, x, z, size * 2.6, (k, ox, oz) => {
    const hold = Math.exp(-(ox * ox + oz * oz) / (size * size));
    const mx = goneX * hold;
    const mz = goneZ * hold;
    const j = Math.floor(k / ACROSS);
    const i = k - j * ACROSS;
    const bi = i - (mx / Math.max(THINNEST, grid.width[j] ?? 1)) * ACROSS;
    const bj = j + mz / dz;
    fresh.push([k, sample(grid.carriedX, bi, bj) + mx, sample(grid.carriedZ, bi, bj) + mz]);
  });
  for (const [k, cx, cz] of fresh) {
    grid.carriedX[k] = cx;
    grid.carriedZ[k] = cz;
  }
}

import * as THREE from "three";
import { seeded } from "../core/random";
import { indices } from "../core/range";
import type { Work } from "../core/slices";

const SIZE = 48;
const SHEETS = 8;
const OCTAVES = [
  [4, 0.55],
  [8, 0.3],
  [16, 0.15],
] as const;

function layer(cells: number, seed: number): (x: number, y: number, z: number) => number {
  const random = seeded(seed);
  const knots = Float32Array.from({ length: cells ** 3 }, () => random());
  const knot = (x: number, y: number, z: number): number =>
    knots[(x % cells) + cells * ((y % cells) + cells * (z % cells))] ?? 0;
  const soft = (t: number): number => t * t * (3 - 2 * t);
  return (x, y, z) => {
    const [px, py, pz] = [(x / SIZE) * cells, (y / SIZE) * cells, (z / SIZE) * cells];
    const [i, j, k] = [Math.floor(px), Math.floor(py), Math.floor(pz)];
    const [fx, fy, fz] = [soft(px - i), soft(py - j), soft(pz - k)];
    const line = (b: number, c: number): number =>
      knot(i, b, c) * (1 - fx) + knot(i + 1, b, c) * fx;
    const sheet = (c: number): number => line(j, c) * (1 - fy) + line(j + 1, c) * fy;
    return sheet(k) * (1 - fz) + sheet(k + 1) * fz;
  };
}

export function* murkField(seed: number): Work<THREE.Data3DTexture> {
  const data = new Uint8Array(SIZE ** 3 * 4);
  for (const channel of indices(0, 3)) {
    const layers = OCTAVES.map(
      ([cells, share], i) => [layer(cells, seed + channel * 31 + i * 7), share] as const,
    );
    for (const z of indices(0, SIZE)) {
      if (z % SHEETS === 0) yield;
      for (const y of indices(0, SIZE))
        for (const x of indices(0, SIZE)) {
          const value = layers.reduce((sum, [at, share]) => sum + share * at(x, y, z), 0);
          data[(x + SIZE * (y + SIZE * z)) * 4 + channel] = Math.round(255 * value);
        }
    }
  }
  const field = new THREE.Data3DTexture(data, SIZE, SIZE, SIZE);
  field.minFilter = field.magFilter = THREE.LinearFilter;
  field.wrapS = field.wrapT = field.wrapR = THREE.RepeatWrapping;
  field.needsUpdate = true;
  return field;
}

import * as THREE from "three";
import { mix } from "../core/ease";
import { indices } from "../core/range";

export const N = 256;

const data = new Uint8Array(N * N);
const seed = { at: 7 };
for (const i of indices(0, data.length)) {
  seed.at = (seed.at * 16807) % 2147483647;
  data[i] = seed.at >> 11;
}

export const noiseMap = new THREE.DataTexture(data, N, N, THREE.RedFormat);
noiseMap.needsUpdate = true;

export function modulo(value: number, size: number): number {
  return value - size * Math.floor(value / size);
}

function texel(x: number, y: number): number {
  return (data[modulo(y, N) * N + x] ?? 0) / 255;
}

function soft(value: number): number {
  const f = value - Math.floor(value);
  return f * f * (3 - 2 * f);
}

export function noise(x: number, y: number, period: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const u = soft(x);
  const x0 = modulo(ix, period);
  const x1 = modulo(ix + 1, period);
  return mix(
    mix(texel(x0, iy), texel(x1, iy), u),
    mix(texel(x0, iy + 1), texel(x1, iy + 1), u),
    soft(y),
  );
}

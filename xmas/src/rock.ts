import { mix, smooth } from "./core/ease";

function hash(x: number, y: number, z: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

function noise(x: number, y: number, z: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const u = smooth(fx);
  const v = smooth(fy);
  const w = smooth(fz);
  const near = mix(
    mix(hash(ix, iy, iz), hash(ix + 1, iy, iz), u),
    mix(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), u),
    v,
  );
  const far = mix(
    mix(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), u),
    mix(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), u),
    v,
  );
  return mix(near, far, w);
}

export function rock(x: number, y: number, z: number): number {
  return (
    noise(x * 1.3, y * 1.3, z * 1.3) * 0.6 +
    noise(x * 3.1, y * 3.1, z * 3.1) * 0.28 +
    noise(x * 7.7, y * 7.7, z * 7.7) * 0.12 -
    0.5
  );
}

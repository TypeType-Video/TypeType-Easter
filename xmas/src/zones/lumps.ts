import { mix, smooth } from "../core/ease";
import type { Random } from "../core/random";
import { indices } from "../core/range";

const AROUND = 16;
const ALONG = 64;
const TALL = 0.035;

export function createLumps(random: Random): (a: number, z: number) => number {
  const grid: number[] = [];
  for (const _ of indices(0, ALONG * ALONG)) grid.push(random());
  const at = (p: number, q: number): number =>
    grid[(((q % ALONG) + ALONG) % ALONG) * ALONG + (((p % AROUND) + AROUND) % AROUND)] ?? 0;
  return (a, z) => {
    const x = (a / (Math.PI * 2)) * AROUND;
    const y = z * 5;
    const [ix, iy] = [Math.floor(x), Math.floor(y)];
    const across = smooth(x - ix);
    const near = mix(at(ix, iy), at(ix + 1, iy), across);
    const far = mix(at(ix, iy + 1), at(ix + 1, iy + 1), across);
    return (mix(near, far, smooth(y - iy)) - 0.5) * TALL;
  };
}

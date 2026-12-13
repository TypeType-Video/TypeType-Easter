import { clamp, smooth } from "./core/ease";
import type { Random } from "./core/random";
import type { Weigh } from "./layered";
import { END, floorY, type Key, sample } from "./path";
import { rock } from "./rock";

export const HATCH_Z = END + 1.3;
export const HOLE = 0.3;
export const DROP = 2.7;
export const BURROW_END = END - 10;
export const MOUTH = HATCH_Z - HOLE;
export const SIDES = 34;
const UPRIGHT = 1.5;
const CRAWLED = 0.26;
const ENTRY = 3;
const ENTRY_HEIGHT = 1.9;
export function stoop(z: number): number {
  return smooth(clamp((z - (MOUTH - ENTRY)) / ENTRY, 0, 1));
}

export function burrowEye(z: number): number {
  return CRAWLED + (UPRIGHT - CRAWLED) * stoop(z);
}

export const EARTH_TILE = 1.3;
export const WIDEST_TILE = EARTH_TILE * 2;
export const RING = 0.08;
export const LUMP = 0.07;
const HANG = 0.1;
const MOUTH_HALF = HOLE - 0.005;
const MOUTH_HEIGHT = 0.84;
const SQUEEZE_LENGTH = 3;
const SQUEEZE_RAMP = 1.1;
const SQUEEZE_HEIGHT = 0.5;
const SQUEEZE_HALF = 0.23;

export type Burrow = {
  readonly hatchX: number;
  floorY(z: number): number;
  ceilingY(z: number): number;
  centerX(z: number): number;
  halfWidth(z: number): number;
  overhead(z: number): number;
  squeeze(z: number): number;
  weigh: Weigh;
};

function keys(
  from: number,
  every: () => number,
  value: (z: number, previous: number) => number,
  first: number,
): Key[] {
  const out: Key[] = [[from, first]];
  const state = { previous: first };
  for (const zAt = { z: from - every() }; zAt.z > BURROW_END - 2; zAt.z -= every()) {
    const z = zAt.z;
    state.previous = value(z, state.previous);
    out.push([z, state.previous]);
  }
  return out;
}

export function opening(z: number): number {
  return smooth(clamp((MOUTH - ENTRY - z) / 1.2, 0, 1));
}

export function createBurrow(random: Random, hatchX: number): Burrow {
  const base = floorY(HATCH_Z) - DROP;
  const floors = keys(
    MOUTH,
    () => 2.5 + random() * 1.8,
    (_, y) => clamp(y + (random() - 0.5) * 0.6, base - 0.6, base + 0.35),
    base,
  );
  const heights = keys(
    MOUTH,
    () => 1.8 + random() * 2.2,
    () => (random() < 0.18 ? 1.15 + random() * 0.2 : 0.84 + random() * 0.2),
    0.95,
  );
  const widths = keys(
    MOUTH,
    () => 1.8 + random() * 2.2,
    () => 0.42 + random() * 0.3,
    0.5,
  );
  const drifts = keys(
    MOUTH,
    () => 3 + random() * 2.5,
    (_, x) => clamp(x + (random() - 0.5) * 0.9, hatchX - 1.2, hatchX + 1.2),
    hatchX,
  );
  const squeezeAt = MOUTH - 4.2 - random() * 1.2;
  const squeeze = (z: number): number => {
    const into = squeezeAt - z;
    return (
      smooth(clamp(into / SQUEEZE_RAMP, 0, 1)) *
      smooth(clamp((SQUEEZE_LENGTH - into) / SQUEEZE_RAMP, 0, 1))
    );
  };

  const shaft = (z: number): boolean => z > MOUTH;
  const ground = (z: number): number => (shaft(z) ? base : sample(floors, z));
  const ceilingY = (z: number): number => {
    if (shaft(z)) return floorY(HATCH_Z) - 0.03;
    const height =
      MOUTH_HEIGHT +
      (ENTRY_HEIGHT - MOUTH_HEIGHT) * stoop(z) +
      (sample(heights, z) - MOUTH_HEIGHT) * opening(z);
    return ground(z) + height + (SQUEEZE_HEIGHT - height) * squeeze(z);
  };
  const halfWidth = (z: number): number => {
    if (shaft(z)) return HOLE;
    const half = MOUTH_HALF + (sample(widths, z) - MOUTH_HALF) * opening(z);
    return half + (SQUEEZE_HALF - half) * squeeze(z);
  };
  const centerX = (z: number): number =>
    shaft(z) ? hatchX : hatchX + (sample(drifts, z) - hatchX) * opening(z);
  const top = floorY(HATCH_Z);

  return {
    hatchX,
    floorY: ground,
    ceilingY,
    centerX,
    halfWidth,
    overhead: (z) => ceilingY(z) - (shaft(z) ? 0 : (LUMP + HANG) * (1 - 0.7 * squeeze(z))),
    squeeze: (z) => (shaft(z) ? 0 : squeeze(z)),
    weigh(x, y, z) {
      const below = top - y + rock(x * 2.1, y * 2.1, z * 2.1) * 0.6;
      const stone = 1 - smooth(clamp((below - 0.2) / 1.1, 0, 1));
      const height = y - ground(z);
      const mud =
        1 -
        smooth(
          clamp(
            (height - 0.2 + rock(x * 3, z * 3, 1.3) * 0.06 + rock(x * 9, y * 9, z * 9) * 0.04) /
              0.12,
            0,
            1,
          ),
        );
      const roots =
        smooth(clamp((rock(x * 1.3 + 5, y * 1.3, z * 1.3) + 0.05) / 0.25, 0, 1)) *
        smooth(clamp(height / 0.4, 0, 1));
      const rest = 1 - stone;
      return [stone, rest * (1 - mud) * (1 - roots), rest * (1 - mud) * roots, rest * mud];
    },
  };
}

import { clamp, smooth } from "./core/ease";
import type { Random } from "./core/random";
import { indices } from "./core/range";
import { HALF, WALL } from "./room-size";

export const DOOR_Z = -HALF - WALL;
export const RUN = 0.28;
export const RISE = 0.19;
export const STEPS = 22;
const LANDING = 4;
export const STAIR_TOP = DOOR_Z - LANDING;
export const STAIR_END = STAIR_TOP - STEPS * RUN;
export const END = -25;
const LOWEST = 0.84;
const HEADROOM = 2.3;
const MOUTH = 1.84;
const CORRIDOR = 2.15;
const SLOPE = 0.05;
const BEAM_CLEAR = 0.12;

export type Key = readonly [z: number, value: number];

type Beam = {
  z: number;
  thick: number;
  drop: number;
  tilt: number;
  pitch: number;
  lean: number;
};

export type Path = {
  ceilingY(z: number): number;
  centerX(z: number): number;
  halfWidth(z: number): number;
  overhead(z: number): number;
  readonly beams: readonly Beam[];
};

export function sample(keys: readonly Key[], z: number): number {
  const first = keys[0];
  const last = keys[keys.length - 1];
  if (!first || !last) return 0;
  if (z >= first[0]) return first[1];
  if (z <= last[0]) return last[1];
  for (const i of indices(1, keys.length)) {
    const a = keys[i - 1];
    const b = keys[i];
    if (a && b && z >= b[0]) return a[1] + (b[1] - a[1]) * smooth((a[0] - z) / (a[0] - b[0]));
  }
  return last[1];
}

export function floorY(z: number): number {
  if (z >= STAIR_TOP) return 0;
  if (z > STAIR_END) return -Math.min(STEPS, Math.ceil((STAIR_TOP - z) / RUN)) * RISE;
  return -STEPS * RISE - (STAIR_END - z) * SLOPE;
}

export function rampY(z: number): number {
  if (z >= STAIR_TOP) return 0;
  if (z > STAIR_END) return -((STAIR_TOP - z) / RUN) * RISE;
  return floorY(z);
}

export function roofSag(z: number): number {
  return Math.min(0.16, 0.004 + Math.max(0, DOOR_Z - z) * 0.012);
}

function heights(random: Random): Key[] {
  const keys: Key[] = [[STAIR_END, HEADROOM]];
  const span = STAIR_END - END;
  const state = { z: STAIR_END - 2.5 - random() * 2, squeezes: 0 };
  while (state.z > END + 4) {
    const t = (STAIR_END - state.z) / span;
    const open = clamp(2.15 - 0.95 * t + (random() - 0.5) * 0.45, LOWEST + 0.25, HEADROOM);
    keys.push([state.z, open]);
    const length = 1.2 + random() * 2.8;
    if (
      t > 0.12 &&
      state.z - length - 3.6 > END + 4 &&
      (random() < 0.3 || (state.squeezes === 0 && t > 0.5))
    ) {
      state.squeezes += 1;
      const low = LOWEST + random() * 0.22;
      keys.push(
        [state.z - 0.7 - random() * 0.6, low],
        [state.z - 0.7 - length, low + random() * 0.1],
      );
      state.z -= length + 1.6 + random();
      keys.push([state.z, clamp(open + (random() - 0.5) * 0.3, LOWEST + 0.3, HEADROOM)]);
    }
    state.z -= 2.4 + random() * 3.2;
  }
  keys.push([END + 2.5, LOWEST + 0.08 + random() * 0.1], [END, LOWEST]);
  return keys;
}

function widths(random: Random): Key[] {
  const keys: Key[] = [
    [DOOR_Z, 0.72],
    [STAIR_TOP + 1, 0.6],
    [STAIR_END, 0.72],
  ];
  for (
    const zAt = { z: STAIR_END - 3 - random() * 3 };
    zAt.z > END + 2;
    zAt.z -= 3 + random() * 3.5
  ) {
    const z = zAt.z;
    const t = (STAIR_END - z) / (STAIR_END - END);
    keys.push([z, clamp(0.92 - 0.26 * t + (random() - 0.5) * 0.24, 0.6, 0.95)]);
  }
  keys.push([END, 0.62]);
  return keys;
}

function drifts(random: Random): Key[] {
  const keys: Key[] = [[STAIR_END - 1, 0]];
  const live = { x: 0 };
  for (const zAt = { z: STAIR_END - 5 - random() * 3 }; zAt.z > END; zAt.z -= 4.5 + random() * 4) {
    const z = zAt.z;
    live.x = clamp(live.x + (random() - 0.5) * 2.2, -0.95, 0.95);
    keys.push([z, live.x]);
  }
  return keys;
}

export function createPath(random: Random): Path {
  const height = heights(random);
  const width = widths(random);
  const drift = drifts(random);
  const ceilingY = (z: number): number => {
    if (z > STAIR_END)
      return Math.min(
        MOUTH + (CORRIDOR - MOUTH) * smooth(clamp(DOOR_Z - z, 0, 1)),
        rampY(z) + HEADROOM,
      );
    return floorY(z) + sample(height, z);
  };
  const halfWidth = (z: number): number => sample(width, z);
  const beams: Beam[] = [];
  for (const zAt = { z: STAIR_END - 1.2 }; zAt.z > END + 1.2; zAt.z -= 1.05 + random() * 0.7) {
    const z = zAt.z;
    const thick = 0.13 + random() * 0.05;
    const low = ceilingY(z) - floorY(z) < 1.35;
    const sag = !low && random() < 0.25 ? 0.03 + random() * 0.05 : 0;
    beams.push({
      z,
      thick,
      drop: low ? thick * 0.3 : thick * 0.9 + sag,
      tilt: (random() - 0.5) * (sag ? 0.12 : 0.05),
      pitch: (random() - 0.5) * 0.06,
      lean: (random() - 0.5) * 0.05,
    });
  }
  const beamBottom = (beam: Beam): number =>
    ceilingY(beam.z) - beam.drop - Math.abs(Math.sin(beam.tilt)) * halfWidth(beam.z);
  return {
    ceilingY,
    centerX: (z) => sample(drift, z),
    halfWidth,
    overhead(z) {
      const held = { lowest: ceilingY(z) - roofSag(z) };
      for (const beam of beams)
        if (Math.abs(beam.z - z) < beam.thick / 2 + BEAM_CLEAR)
          held.lowest = Math.min(held.lowest, beamBottom(beam));
      return held.lowest;
    },
    beams,
  };
}

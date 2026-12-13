import { clamp } from "./core/ease";
import { indices } from "./core/range";
import { DOOR_W, HALF, HINGE_X, LEAF_T, LEAF_W, WALL } from "./room-size";
import { FEET, type Obstacle } from "./rubble";
import type { Walker } from "./walk";

const PASSABLE = 0.6;
const MARGIN = 0.3;
const BODY = 0.25;
const LEAF_BODY = 0.13;
const GAP = DOOR_W / 2 - 0.2;
export const OUTER = -HALF - WALL;

export type Lane = {
  centerX(z: number): number;
  halfWidth(z: number): number;
  near: number;
  far: number;
};

type Phase = "closed" | "stuck" | "opening" | "open" | "closing" | "shut";

export type Point = { x: number; z: number };

export type Gate = { phase: Phase; swing: number; stones: Obstacle[]; lane: Lane };

function nearSegment(
  x: number,
  z: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  radius: number,
): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
  return Math.hypot(x - ax - dx * t, z - az - dz * t) < radius;
}

function passable(state: Gate): boolean {
  return (state.phase === "opening" || state.phase === "open") && state.swing >= PASSABLE;
}

function leafHit(state: Gate, x: number, z: number): boolean {
  if (state.swing <= 0) return false;
  const angle = (Math.PI / 2) * state.swing;
  const inward = LEAF_T / 2 + 0.004;
  const ax = HINGE_X + inward * Math.sin(angle);
  const az = OUTER + inward * Math.cos(angle);
  return nearSegment(
    x,
    z,
    ax,
    az,
    ax + LEAF_W * Math.cos(angle),
    az - LEAF_W * Math.sin(angle),
    LEAF_BODY,
  );
}

function touching(state: Gate, x: number, z: number): Obstacle | undefined {
  return state.stones.find(
    (stone) =>
      Math.abs(z - stone.z) < stone.r + FEET &&
      Math.hypot(x - stone.x, z - stone.z) < stone.r + FEET,
  );
}
function clearance(state: Gate, z: number): number {
  return Math.max(0, state.lane.halfWidth(z) - BODY);
}
function blocked(state: Gate, x: number, z: number): boolean {
  if (z > OUTER) return !(passable(state) && Math.abs(x) <= GAP);
  return (
    Math.abs(x - state.lane.centerX(z)) > clearance(state, z) + 1e-6 ||
    z < state.lane.far ||
    z > state.lane.near ||
    leafHit(state, x, z)
  );
}

export function confineTo(state: Gate, walker: Walker, previous: Point): void {
  if (Math.abs(previous.x) >= HALF || Math.abs(previous.z) >= HALF) {
    if (walker.z <= OUTER && previous.z <= OUTER) {
      const inLane = (): void => {
        walker.z = clamp(walker.z, state.lane.far, state.lane.near);
        const center = state.lane.centerX(walker.z);
        walker.x = clamp(
          walker.x,
          center - clearance(state, walker.z),
          center + clearance(state, walker.z),
        );
      };
      inLane();
      for (const _ of indices(0, 3)) {
        const stone = touching(state, walker.x, walker.z);
        if (!stone) break;
        const push =
          (stone.r + FEET + 0.001) /
          Math.max(1e-4, Math.hypot(walker.x - stone.x, walker.z - stone.z));
        walker.x = stone.x + (walker.x - stone.x) * push;
        walker.z = stone.z + (walker.z - stone.z) * push;
        inLane();
      }
      if (touching(state, walker.x, walker.z) || leafHit(state, walker.x, walker.z)) {
        walker.x = previous.x;
        walker.z = previous.z;
      }
      return;
    }
    if (blocked(state, walker.x, previous.z)) walker.x = previous.x;
    if (blocked(state, walker.x, walker.z)) walker.z = previous.z;
    for (const _ of indices(0, 3)) {
      const stone = touching(state, walker.x, walker.z);
      if (!stone) return;
      const dx = walker.x - stone.x;
      const dz = walker.z - stone.z;
      const push = (stone.r + FEET + 0.001) / Math.max(1e-4, Math.hypot(dx, dz));
      walker.x = stone.x + dx * push;
      walker.z = stone.z + dz * push;
    }
    if (touching(state, walker.x, walker.z) || blocked(state, walker.x, walker.z)) {
      walker.x = previous.x;
      walker.z = previous.z;
    }
    return;
  }
  const limit = HALF - MARGIN;
  walker.z = Math.min(limit, walker.z);
  if (previous.z < -limit && passable(state)) walker.x = clamp(walker.x, -GAP, GAP);
  else walker.x = clamp(walker.x, -limit, limit);
  if (!(passable(state) && Math.abs(walker.x) <= GAP)) walker.z = Math.max(-limit, walker.z);
}

import type * as THREE from "three";
import { settle } from "../core/ease";
import { fallen, mouth } from "./depth";
import { hash } from "./hash";
import { LONG } from "./head-size";
import { type Head, PULL } from "./lamp-pose";
import { clearLimb, type Limb, vec } from "./limb";
import type { Shape } from "./shape";
import { BAR, duelAt } from "./time";
import { pointOn } from "./wall";

const KEEP = 0.58;
const HOLD = 0.965;

export type Grip = {
  readonly limb: Limb;
  readonly held: boolean;
  readonly age: number;
  readonly angle: number;
};

function below(t: number): number {
  return -mouth(Math.max(0, t)) - 5;
}

export function climb(side: 0 | 1, t: number, shape: Shape, head: Head): Grip {
  const m = side ? 1 : -1;
  const turns = t / PULL + side * 0.5;
  const n = Math.floor(turns);
  const phase = turns - n;
  const taken = (n - side * 0.5) * PULL;
  const lift = side ? 0.35 * duelAt(t / BAR) : 0;
  const angleOf = (k: number): number => {
    const up = 0.16 + 0.42 * hash(k * 2 + side) + lift;
    return side ? up : Math.PI - up;
  };
  const depthAt = (when: number): number => below(taken) + fallen(when) - fallen(taken);
  const spot = (angle: number, z: number, k: number): THREE.Vector3 => {
    const flesh = pointOn(shape, angle, z);
    return vec(flesh.x * k, flesh.y * k, z);
  };
  const shoulder = vec(head.x + m * 3.45, head.y + 0.75, head.z - 0.35);
  const reach = (hand: THREE.Vector3): Limb =>
    clearLimb(shoulder, hand, LONG.climb, vec(m * -0.7, 1, 0.4), shape);
  const angle = angleOf(n);
  if (phase < KEEP)
    return { limb: reach(spot(angle, depthAt(t), HOLD)), held: true, age: phase * PULL, angle };
  const k = settle((phase - KEEP) / (1 - KEEP));
  const next = angleOf(n + 1);
  const left = depthAt(taken + KEEP * PULL);
  const z = left + (below(taken + PULL) - left) * k;
  const hand = spot(angle + (next - angle) * k, z, HOLD - 0.2 * Math.sin(Math.PI * k));
  return { limb: reach(hand), held: false, age: 0, angle: next };
}

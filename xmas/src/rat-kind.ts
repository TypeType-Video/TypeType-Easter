import type * as THREE from "three";
import type { Hearing } from "./burrow-audio";
import type { Body } from "./surface";
import type { Trail } from "./trail";

export const SPINE = 0.05;

export type Leg = {
  front: boolean;
  side: number;
  trot: number;
  bound: number;
  planted: THREE.Vector3;
  from: THREE.Vector3;
  step: number;
  swinging: boolean;
};
type Mode = "run" | "pause" | "freeze";

export type Rat = Body & {
  trail: Trail;
  live: boolean;
  dir: number;
  lane: number;
  mode: Mode;
  timer: number;
  speed: number;
  goal: number;
  cycle: number;
  yaw: number;
  yawGoal: number;
  nextLook: number;
  rear: number;
  rearing: number;
  whisk: number;
  met: boolean;
  shy: boolean;
  legs: Leg[];
};

export type RatSenses = { ears: Hearing | null; fear: ((amount: number) => void) | null };

export type RatContext = RatSenses & {
  vp: number;
  camera: THREE.Vector3;
  look: THREE.Vector3;
  playerSide: number;
  avoid: readonly THREE.Vector3[];
};

export const HIPS = {
  front: {
    x: 0.016,
    y: 0.026,
    z: 0.04,
    upper: 0.024,
    lower: 0.02,
    paw: 0.011,
    thigh: 0.009,
    shin: 0.0038,
  },
  hind: {
    x: 0.022,
    y: 0.034,
    z: -0.05,
    upper: 0.032,
    lower: 0.026,
    paw: 0.022,
    thigh: 0.014,
    shin: 0.0045,
  },
} as const;

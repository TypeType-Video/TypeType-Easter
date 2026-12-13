import type * as THREE from "three";

export type DrainState = {
  phase: "plug" | "whirl" | "fall" | "done";
  rub: number;
  on: boolean;
  t: number;
  a: number;
  a0: number;
  r0: number;
  y0: number;
  u: number;
  v: number;
  speed: number;
  tick: number;
  gone: number;
  jolt: number;
};
export type Ears = { scrub(v: number): void; glop(): void; knock(v: number): void };
export type Sea = {
  u: {
    uW: { value: number };
    uVort: { value: THREE.Vector4 };
    uSpin: { value: number };
    uSuck: { value: number };
  };
  state: { W: number };
  level(x: number, z: number): number;
};

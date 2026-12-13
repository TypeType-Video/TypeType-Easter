import type * as THREE from "three";
import { smoothstep } from "../core/ease";
import { feet, mouth } from "./depth";
import { HEAD, LONG, mouthLine, PIX } from "./head-size";
import { between, type Limb, solve, vec } from "./limb";
import { BAR, BEAT, duelAt, lastBefore } from "./time";

export const PULL = BEAT * 2;

export type Head = {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly far: number;
};

function bite(bar: number, at: number): number {
  return smoothstep(at - 0.2, at - 0.04, bar) * (1 - smoothstep(at, at + 0.07, bar));
}

export function gapeAt(t: number): number {
  const bar = t / BAR;
  return Math.max(
    smoothstep(66.3, 67, bar),
    0.45 * bite(bar, 64),
    0.55 * bite(bar, 65),
    0.7 * bite(bar, 66),
  );
}

export function headAt(t: number): Head {
  const far = mouth(t);
  const near = smoothstep(10, 3, far);
  const still = 1 - near;
  const pull = (t / PULL) * Math.PI * 2;
  const foot = t - lastBefore(feet, t);
  const sway = -0.4 * Math.cos(pull) + 0.15 * Math.sin(t * 0.8);
  const bob = 0.28 * Math.cos(pull * 2 + 0.6) + 0.15 * Math.sin(t * 1.3);
  const centred = (mouthLine(gapeAt(t)) + HEAD.h / 2 - HEAD.cy) * PIX;
  return {
    x: (-2.1 * duelAt(t / BAR) + sway) * still,
    y: (-0.2 + bob + 0.12 * Math.exp(-foot * 8)) * still + near * centred,
    z: -far + 0.35 * Math.sin(pull * 2) * still,
    far,
  };
}

export function littleAt(t: number, head: Head): THREE.Vector3 {
  const x = 4.1 + 0.25 * Math.sin(t * 0.9 + 1);
  const y = -0.6 + 0.3 * Math.sin(t * 1.5 + 2);
  return between(
    vec(head.x + 1, head.y, head.z - 1.8),
    vec(x, y, -head.far + 4.6),
    duelAt(t / BAR),
  );
}

export function neckRoot(head: Head): THREE.Vector3 {
  return vec(head.x + 3.2, head.y + 1.3, head.z - 0.5);
}

export function neck(head: Head, little: THREE.Vector3): Limb {
  return solve(
    neckRoot(head),
    vec(little.x + 0.4, little.y + 1.2, little.z - 0.5),
    LONG.neck,
    vec(0.2, 1, -0.5),
  );
}

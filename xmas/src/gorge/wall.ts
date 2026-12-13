import { bell, mix, smoothstep } from "../core/ease";
import { modulo, noise } from "./noise";
import type { Shape } from "./shape";

export const ROOM = 10.2;
const ROUND = 2 * Math.PI;

type Touch = { readonly x: number; readonly y: number; readonly r: number };

function apart(a: number, b: number): number {
  return Math.abs(modulo(a - b + Math.PI, ROUND) - Math.PI);
}

function lumpsAt(angle: number, along: number): number {
  const u = modulo(angle, ROUND) / ROUND;
  const twist = 1.4 * Math.sin(along * 0.11) + 0.8 * Math.sin(along * 0.043 + 2);
  const muscle = 0.5 + 0.5 * Math.sin(9 * angle + twist);
  const big = noise(u * 14, along * 0.34, 14);
  const small = noise(u * 40, along * 1.15, 40);
  const ringed = (0.5 + 0.5 * Math.sin(along * 1.05 + 2.2 * big)) ** 3;
  return 0.42 * muscle * muscle + 0.62 * big + 0.16 * small + 0.3 * ringed;
}

function voiced(s: Shape, angle: number, along: number): number {
  const c = Math.cos(angle);
  const low = Math.sin(along * 1.5 + s.time * 46);
  const high = Math.sin(along * 3.4 + s.time * 80);
  const left = s.left * smoothstep(0.2, -0.75, c) * (0.2 * low + 0.16);
  const right = s.right * smoothstep(-0.2, 0.75, c) * (0.13 * high + 0.1);
  const cords =
    0.22 * bell(apart(angle, Math.PI), 0.3) * (1 + 0.35 * s.left * low) +
    0.12 * bell(apart(angle, 0), 0.22) * (1 + 0.35 * s.right * high);
  return left + right + s.cord * cords;
}

function chambered(s: Shape, r: number, lumps: number, z: number): number {
  const past = -s.mouth + s.open - z;
  const narrow = r - s.chamber * (0.7 - 0.6 * s.cord) * bell(past + 1.5, 1.8);
  const wide = mix(narrow, ROOM - 1.6 * lumps, s.chamber * smoothstep(0, 4.5, past));
  const bottom = Math.max(0, past - s.open - 25) / 10;
  return wide * mix(1, Math.sqrt(Math.max(0, 1 - bottom * bottom)), s.chamber);
}

function wall(s: Shape, angle: number, z: number): Touch {
  const along = s.fallen - z;
  const lumps = lumpsAt(angle, along);
  const tube = (5.9 - lumps - voiced(s, angle, along)) * (1 - s.beat * 0.085);
  const at = { x: 0, y: 0, r: chambered(s, tube, lumps, z) };
  for (const fold of s.folds) {
    const near = bell(z - fold.z, z > fold.z ? 1.9 : 1.2);
    const lip = 1 + 0.11 * Math.cos(9 * angle + fold.x * 7) + 0.04 * Math.cos(23 * angle);
    at.r = mix(at.r, fold.r * lip, near);
    at.x = mix(at.x, fold.x, near);
    at.y = mix(at.y, fold.y, near);
  }
  return at;
}

export function room(s: Shape, x: number, y: number, z: number): number {
  const middle = wall(s, Math.atan2(y, x), z);
  const dx = x - middle.x;
  const dy = y - middle.y;
  return wall(s, Math.atan2(dy, dx), z).r - Math.hypot(dx, dy);
}

export function pointOn(s: Shape, angle: number, z: number): { x: number; y: number; z: number } {
  const at = wall(s, angle, z);
  return { x: at.x + at.r * Math.cos(angle), y: at.y + at.r * Math.sin(angle), z };
}

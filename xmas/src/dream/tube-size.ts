import * as THREE from "three";
import { ramp } from "./glsl";
import { LOWER } from "./pool-size";

export const LONG = 124;
export const Z0 = LOWER.z;
const FLAT = LOWER.flat;
export const DOOR_S = 33;
const TWIST: [number, number] = [50, 84];
export const CY = LOWER.y + FLAT;
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export function section(s: number): { a: number; b: number; n: number } {
  const round = ramp(42, 54, s);
  const grow = ramp(86, 99, s);
  const shrink = ramp(104, 121, s);
  const square = ramp(112, 122, s);
  const a = lerp(lerp(lerp(2.2, 3.1, round), 6.4, grow), 1.5, shrink);
  const b = lerp(lerp(lerp(FLAT, 3.1, round), 6.4, grow), 1.62, shrink);
  return { a, b, n: lerp(lerp(9, 2, round), 7, square) };
}
export function surface(s: number, th: number, out = new THREE.Vector3()): THREE.Vector3 {
  const { a, b, n } = section(s);
  const c = Math.cos(th);
  const d = Math.sin(th);
  const r = (Math.abs(c / a) ** n + Math.abs(d / b) ** n) ** (-1 / n);
  return out.set(c * r, CY + d * r, Z0 - s);
}
export const lineAt = (s: number): number => -Math.PI / 2 + Math.PI * ramp(TWIST[0], TWIST[1], s);
const tip = new THREE.Vector3();
const tail = new THREE.Vector3();
export const arcAt = (s: number, th = lineAt(s)): number =>
  Math.max(0.4, surface(s, th + 0.01, tip).distanceTo(surface(s, th - 0.01, tail)) / 0.02);
export const reach = (s: number): number => {
  const { a } = section(s);
  const free = ramp(50, 58, s) * (1 - ramp(94, 112, s));
  return lerp(Math.min(a - 0.5, s < 60 ? 1.7 : a), Math.PI * 1.001 * a, free);
};
const a0 = new THREE.Vector3();
const a1 = new THREE.Vector3();
const a2 = new THREE.Vector3();
export function frame(s: number, x: number) {
  const th0 = lineAt(s);
  const e = 0.01;
  const th = th0 + x / arcAt(s, th0);
  const pos = surface(s, th).clone();
  const right = surface(s, th + e, a0)
    .clone()
    .sub(surface(s, th - e, a1))
    .normalize();
  const d = 0.15;
  const th2 = lineAt(s + d) + (th - th0);
  const ahead = surface(s + d, th2, a2)
    .clone()
    .sub(pos)
    .normalize();
  const up = new THREE.Vector3().crossVectors(right, ahead).normalize();
  right.crossVectors(ahead, up);
  return {
    pos,
    right,
    up,
    ahead,
    th,
    basis: new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(right, up, ahead.clone().negate()),
    ),
  };
}
export const YARD = 32;

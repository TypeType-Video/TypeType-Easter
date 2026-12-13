import * as THREE from "three";
import { range } from "../core/range";
import type { Shape } from "./shape";
import { room } from "./wall";

const REACH = 1.985;
const SPARE = 0.55;

export type Limb = {
  readonly from: THREE.Vector3;
  readonly bend: THREE.Vector3;
  readonly to: THREE.Vector3;
};

export function vec(x: number, y: number, z: number): THREE.Vector3 {
  return new THREE.Vector3(x, y, z);
}

export function between(a: THREE.Vector3, b: THREE.Vector3, k: number): THREE.Vector3 {
  return a.clone().lerp(b, k);
}

export function solve(
  from: THREE.Vector3,
  want: THREE.Vector3,
  bone: number,
  pole: THREE.Vector3,
): Limb {
  const along = want.clone().sub(from);
  const far = along.length() || 1e-3;
  const span = Math.min(far, bone * REACH);
  along.multiplyScalar(1 / far);
  const to = from.clone().addScaledVector(along, span);
  const side = pole.clone().addScaledVector(along, -pole.dot(along)).normalize();
  const height = Math.sqrt(Math.max(0, bone * bone - (span * span) / 4));
  return { from, bend: between(from, to, 0.5).addScaledVector(side, height), to };
}

function clears({ from, bend, to }: Limb, shape: Shape): boolean {
  return [bend, between(from, bend, 0.5), between(bend, to, 0.5)].every(
    (p) => p.z > 0 || room(shape, p.x, p.y, p.z) > SPARE,
  );
}

const AWAY = range(0, 67).map((step) => step * 0.06);

export function clearLimb(
  from: THREE.Vector3,
  want: THREE.Vector3,
  bone: number,
  pole: THREE.Vector3,
  shape: Shape,
): Limb {
  const first = solve(from, want, bone, pole);
  if (clears(first, shape)) return first;
  const x = (first.from.x + first.to.x) / 2;
  const y = (first.from.y + first.to.y) / 2;
  const out = Math.hypot(x, y) || 1;
  const unit = pole.clone().normalize();
  const found = { limb: first };
  for (const k of AWAY.slice(1)) {
    const turned = unit.clone().add(vec((-x / out) * k, (-y / out) * k, 0.15 * k));
    found.limb = solve(from, want, bone, turned);
    if (clears(found.limb, shape)) break;
  }
  return found.limb;
}

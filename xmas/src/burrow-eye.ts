import * as THREE from "three";
import { type Burrow, MOUTH } from "./burrow";
import { indices } from "./core/range";

function keepInside(burrow: Burrow, point: THREE.Vector3, margin = 0.1): void {
  if (point.z > MOUTH) return;
  const { cx, mid, rx, ry } = section(burrow, point.z, margin);
  const out = Math.hypot((point.x - cx) / rx, (point.y - mid) / ry);
  if (out <= 1) return;
  point.x = cx + (point.x - cx) / out;
  point.y = mid + (point.y - mid) / out;
}

function section(
  burrow: Burrow,
  z: number,
  margin: number,
): { cx: number; mid: number; rx: number; ry: number } {
  const floor = burrow.floorY(z);
  const ceiling = burrow.ceilingY(z);
  return {
    cx: burrow.centerX(z),
    mid: (floor + ceiling) / 2,
    rx: Math.max(0.01, burrow.halfWidth(z) - margin),
    ry: Math.max(0.01, (ceiling - floor) / 2 - margin),
  };
}

const GLARE = 0.6;
const PACE = 0.04;
const BROW = 0.36;
const forward = new THREE.Vector3();
const ray = new THREE.Vector3();
const point = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

function reachOf(burrow: Burrow, from: THREE.Vector3, along: THREE.Vector3, end: number): number {
  for (const step of indices(1, Math.ceil(GLARE / PACE))) {
    point.copy(from).addScaledVector(along, step * PACE);
    if (point.z < end) return step * PACE;
    const { cx, mid, rx, ry } = section(burrow, point.z, 0);
    if (Math.hypot((point.x - cx) / rx, (point.y - mid) / ry) > 1) return step * PACE;
  }
  return GLARE;
}

function lampFor(burrow: Burrow, eye: THREE.Camera, end: number): number {
  if (eye.position.z > MOUTH) return 1;
  eye.getWorldDirection(forward);
  ray.copy(forward).addScaledVector(UP, BROW).normalize();
  const reach = Math.min(
    reachOf(burrow, eye.position, forward, end),
    reachOf(burrow, eye.position, ray, end),
  );
  return Math.max(0.03, (reach / GLARE) ** 2);
}

export function holdEye(burrow: Burrow, eye: THREE.Camera, end: number): number {
  keepInside(burrow, eye.position);
  eye.updateMatrixWorld();
  return lampFor(burrow, eye, end);
}

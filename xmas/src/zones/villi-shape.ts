import * as THREE from "three";
import { indices } from "../core/range";

export const FINGER = 0.016;
const WIDTH = 0.0022;
const FLAT = 0.7;

function villus(steps: number): THREE.Vector2[] {
  const points: THREE.Vector2[] = [new THREE.Vector2(0, 0)];
  for (const k of indices(0, steps + 1)) {
    const s = k / steps;
    const t =
      s < 0.5 ? 0.82 * (s / 0.5) ** 1.4 : 0.82 + 0.18 * Math.sin(((s - 0.5) / 0.5) * (Math.PI / 2));
    const body = 1 + 0.5 * (1 - Math.min(1, t / 0.22)) ** 2 - 0.12 * t;
    const tip = t > 0.82 ? Math.sqrt(Math.max(0, 1 - ((t - 0.82) / 0.18) ** 2)) : 1;
    points.push(new THREE.Vector2(WIDTH * body * tip, FINGER * t));
  }
  return points;
}

export function fingers(steps: number, sides: number): THREE.InstancedBufferGeometry {
  const finger = new THREE.LatheGeometry(villus(steps), sides);
  finger.scale(1, 1, FLAT);
  finger.computeVertexNormals();
  const shape = new THREE.InstancedBufferGeometry();
  shape.index = finger.index;
  shape.setAttribute("position", finger.getAttribute("position"));
  shape.setAttribute("normal", finger.getAttribute("normal"));
  return shape;
}

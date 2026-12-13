import * as THREE from "three";
import type { Random } from "./core/random";
import { indices, range } from "./core/range";
import { DOOR_Z } from "./flesh-earth";
import type { Surface } from "./surface";

export const PLANK = 0.034;
const LIP_RINGS = 7;
const DENSE = 5;

export function lipGeometry(
  surface: Surface,
  cx: number,
  cy: number,
  hw: number,
  hh: number,
  random: Random,
): THREE.BufferGeometry {
  const v = surface.ringOf(DOOR_Z);
  const sides = surface.sides * DENSE;
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const positions: number[] = [];
  const index: number[] = [];
  const phase = random() * 10;
  for (const i of indices(0, sides + 1)) {
    const u = (i % sides) / DENSE;
    surface.at(u, v, point, normal);
    const outer = point.clone().addScaledVector(normal, -0.04);
    const dx = outer.x - cx;
    const dy = outer.y - cy;
    const t = Math.min(hw / Math.max(1e-4, Math.abs(dx)), hh / Math.max(1e-4, Math.abs(dy)));
    const inner = new THREE.Vector3(cx + dx * t, cy + dy * t, DOOR_Z + PLANK + 0.012);
    const roll = inner
      .clone()
      .sub(new THREE.Vector3(cx, cy, inner.z))
      .setZ(0)
      .normalize();
    positions.push(inner.x + roll.x * 0.03, inner.y + roll.y * 0.03, DOOR_Z - 0.04);
    for (const k of indices(0, LIP_RINGS + 1)) {
      const s = k / LIP_RINGS;
      const p = inner.clone().lerp(outer, s);
      const swell =
        Math.sin(Math.PI * Math.min(1, s * 1.25)) *
        (0.07 + 0.04 * Math.sin(u * 0.9 + phase) * Math.sin(u * 0.37 + k));
      p.z = DOOR_Z + PLANK + 0.012 + swell + (1 - s) * 0.01 - s * s * 0.06;
      positions.push(p.x, p.y, p.z);
    }
  }
  const row = LIP_RINGS + 2;
  for (const i of indices(0, sides)) {
    for (const k of indices(0, LIP_RINGS + 1)) {
      const a = i * row + k;
      const b = a + row;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return facing(geometry, new THREE.Vector3(0, 0, 1));
}

function facing(geometry: THREE.BufferGeometry, towards: THREE.Vector3): THREE.BufferGeometry {
  const normal = geometry.getAttribute("normal");
  const state = { score: 0 };
  for (const i of range(0, normal.count, 3))
    state.score +=
      normal.getX(i) * towards.x + normal.getY(i) * towards.y + normal.getZ(i) * towards.z;
  return state.score >= 0 ? geometry : flip(geometry);
}

function flip(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const index = geometry.getIndex();
  if (!index) return geometry;
  const flipped = Array.from(index.array);
  for (const i of range(0, flipped.length, 3))
    [flipped[i + 1], flipped[i + 2]] = [flipped[i + 2] ?? 0, flipped[i + 1] ?? 0];
  geometry.setIndex(flipped);
  geometry.computeVertexNormals();
  return geometry;
}

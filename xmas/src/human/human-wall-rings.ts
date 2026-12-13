import * as THREE from "three";
import { indices, range } from "../core/range";
import type { Surface } from "../surface";
import { type Imprint, SQUEEZE } from "./human-imprint";

export const BEHIND = 2.3;
export const AHEAD = 1.2;
const SPACING = 0.07;
const AROUND = 40;
const RELAX = 0.99;
const YIELDS = 0.5;

export type Dents = { dent: Float32Array<ArrayBuffer>; from: number };

export type Rings = {
  readonly vertices: Float32Array<ArrayBuffer>;
  readonly rings: number;
  readonly cols: number;
  readonly first: number;
  readonly last: number;
};

const centre = new THREE.Vector3();
const out = new THREE.Vector3();
const p = new THREE.Vector3();
const q = new THREE.Vector3();

function carryDents(dents: Dents, first: number, every: number, size: number, cols: number): void {
  const kept = new Float32Array(size);
  const shift = Math.round((first - dents.from) / every);
  for (const i of indices(0, size)) {
    const old = i + shift * cols;
    if (old >= 0 && old < dents.dent.length) kept[i] = (dents.dent[old] ?? 0) * RELAX;
  }
  dents.dent = kept;
  dents.from = first;
}

function press(
  vertices: Float32Array,
  from: number,
  to: number,
  soft: number,
  imprint: Imprint,
  dents: Dents,
): void {
  for (const i of range(from, to, 3)) {
    p.set(vertices[i] ?? 0, vertices[i + 1] ?? 0, vertices[i + 2] ?? 0);
    out.copy(p).sub(centre).setZ(0).normalize();
    q.copy(p);
    imprint.push(p, out, SPACING / 2 - SQUEEZE, soft);
    const pressed = Math.min(soft, Math.max(YIELDS * p.distanceTo(q), dents.dent[i / 3] ?? 0));
    dents.dent[i / 3] = pressed;
    p.copy(q).addScaledVector(out, pressed);
    vertices[i] = p.x;
    vertices[i + 1] = p.y;
    vertices[i + 2] = p.z;
  }
}

export function layRings(
  surface: Surface,
  z: number,
  soft: number,
  imprint: Imprint,
  dents: Dents,
): Rings {
  const every = SPACING / surface.step;
  const first = Math.floor(surface.ringOf(z + BEHIND) / every) * every;
  const last = surface.ringOf(z - AHEAD);
  const rings = Math.max(2, Math.ceil((last - first) / every) + 1);
  const cols = surface.open ? AROUND + 1 : AROUND;
  const vertices = new Float32Array(rings * cols * 3);
  carryDents(dents, first, every, rings * cols, cols);
  const live = { k: 0 };
  for (const r of indices(0, rings)) {
    const along = Math.min(last, first + r * every);
    const v = Math.min(surface.last, Math.max(surface.first, along));
    const past = (v - along) * surface.step;
    const start = live.k;
    centre.set(0, 0, 0);
    for (const c of indices(0, cols)) {
      surface.at((surface.sides * c) / AROUND, v, p);
      p.z += past;
      vertices[live.k] = p.x;
      vertices[live.k + 1] = p.y;
      vertices[live.k + 2] = p.z;
      centre.add(p);
      live.k += 3;
    }
    if (soft <= 0 || surface.open) continue;
    centre.multiplyScalar(1 / cols);
    press(vertices, start, live.k, soft, imprint, dents);
  }
  return { vertices, rings, cols, first, last };
}

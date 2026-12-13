import * as THREE from "three";
import { indices, range } from "../core/range";
import type { Surface } from "../surface";

const STILL = 0.001;
const VOTERS = 9;

export type WallGrid = {
  normals: Float32Array<ArrayBuffer>;
  positions: Float32Array<ArrayBuffer>;
  rows: number;
  width: number;
  first: number;
  last: number;
};

const a = new THREE.Vector3();
const b = new THREE.Vector3();
const c = new THREE.Vector3();
const inward = new THREE.Vector3();
const facing = new WeakMap<Surface, boolean>();

export function still(next: Float32Array, laid: Float32Array): boolean {
  for (const i of indices(0, next.length))
    if (Math.abs((next[i] ?? 0) - (laid[i] ?? 0)) > STILL) return false;
  return true;
}

function vertexAt(vertices: Float32Array, i: number, into: THREE.Vector3): THREE.Vector3 {
  return into.set(vertices[i * 3] ?? 0, vertices[i * 3 + 1] ?? 0, vertices[i * 3 + 2] ?? 0);
}

function facesInward(surface: Surface): boolean {
  const known = facing.get(surface);
  if (known !== undefined) return known;
  const votes = { inward: 0 };
  const v = (surface.first + surface.last) / 2;
  for (const i of indices(0, VOTERS)) {
    const u = (surface.sides * (i + 0.5)) / VOTERS;
    surface.at(u, v, a, inward);
    surface.at(u, v + 1, b);
    surface.at(u + 1, v, c);
    votes.inward += Math.sign(b.sub(a).cross(c.sub(a)).dot(inward));
  }
  facing.set(surface, votes.inward > 0);
  return votes.inward > 0;
}

export function wallTriangles(
  surface: Surface,
  rings: number,
  cols: number,
): Uint32Array<ArrayBuffer> {
  const span = surface.open ? cols - 1 : cols;
  const inner = facesInward(surface);
  const triangles = new Uint32Array((rings - 1) * span * 6);
  for (const r of indices(0, rings - 1)) {
    for (const col of indices(0, span)) {
      const k = (r * span + col) * 6;
      const first = r * cols + col;
      const next = r * cols + ((col + 1) % cols);
      const below = first + cols;
      const across = next + cols;
      triangles[k] = first;
      triangles[k + 1] = inner ? below : next;
      triangles[k + 2] = inner ? next : below;
      triangles[k + 3] = next;
      triangles[k + 4] = inner ? below : across;
      triangles[k + 5] = inner ? across : below;
    }
  }
  return triangles;
}

function add(out: Float32Array, v: number, by: THREE.Vector3): void {
  out[v] = (out[v] ?? 0) + by.x;
  out[v + 1] = (out[v + 1] ?? 0) + by.y;
  out[v + 2] = (out[v + 2] ?? 0) + by.z;
}

export function faceNormals(
  vertices: Float32Array,
  triangles: Uint32Array,
): Float32Array<ArrayBuffer> {
  const out = new Float32Array(vertices.length);
  for (const t of range(0, triangles.length, 3)) {
    const i = triangles[t] ?? 0;
    const j = triangles[t + 1] ?? 0;
    const k = triangles[t + 2] ?? 0;
    vertexAt(vertices, i, a);
    vertexAt(vertices, j, b).sub(a);
    vertexAt(vertices, k, c).sub(a);
    b.cross(c);
    add(out, i * 3, b);
    add(out, j * 3, b);
    add(out, k * 3, b);
  }
  for (const v of range(0, out.length, 3)) {
    const l = Math.hypot(out[v] ?? 0, out[v + 1] ?? 0, out[v + 2] ?? 0) || 1;
    out[v] = (out[v] ?? 0) / l;
    out[v + 1] = (out[v + 1] ?? 0) / l;
    out[v + 2] = (out[v + 2] ?? 0) / l;
  }
  return out;
}

export function normalNear(
  grid: WallGrid,
  row: number,
  point: { readonly x: number; readonly y: number; readonly z: number },
  normal: THREE.Vector3,
): void {
  const base = Math.min(grid.rows - 1, Math.max(0, row)) * grid.width;
  const held = { best: 0, nearest: Number.POSITIVE_INFINITY };
  for (const col of indices(0, grid.width)) {
    const i = (base + col) * 3;
    const d =
      ((grid.positions[i] ?? 0) - point.x) ** 2 +
      ((grid.positions[i + 1] ?? 0) - point.y) ** 2 +
      ((grid.positions[i + 2] ?? 0) - point.z) ** 2;
    if (d < held.nearest) {
      held.nearest = d;
      held.best = i;
    }
  }
  normal.set(
    grid.normals[held.best] ?? 0,
    grid.normals[held.best + 1] ?? 1,
    grid.normals[held.best + 2] ?? 0,
  );
}

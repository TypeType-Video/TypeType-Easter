import * as THREE from "three";
import { indices, range } from "../core/range";
import { smoothMask, welded } from "./mask-smooth";

function sameKind(like: THREE.TypedArray, length: number): THREE.TypedArray {
  if (like instanceof Uint16Array) return new Uint16Array(length);
  if (like instanceof Uint8Array) return new Uint8Array(length);
  if (like instanceof Uint32Array) return new Uint32Array(length);
  if (like instanceof Int16Array) return new Int16Array(length);
  if (like instanceof Int8Array) return new Int8Array(length);
  if (like instanceof Int32Array) return new Int32Array(length);
  return new Float32Array(length);
}

export function tauten(geometry: THREE.BufferGeometry): void {
  if (!geometry.getIndex()) return;
  close(geometry);
  smoothMask(geometry);
}

function close(geometry: THREE.BufferGeometry): void {
  const index = geometry.getIndex();
  const position = geometry.getAttribute("position");
  if (!index) return;
  const { of } = welded(position);
  const edges = new Map<string, [number, number]>();
  for (const t of range(0, index.count, 3)) {
    for (const k of indices(0, 3)) {
      const a = index.getX(t + k);
      const b = index.getX(t + ((k + 1) % 3));
      const key = [of[a] ?? 0, of[b] ?? 0].sort((x, y) => x - y).join(",");
      if (edges.has(key)) edges.delete(key);
      else edges.set(key, [a, b]);
    }
  }
  const next = new Map<number, number>();
  const vertexOf = new Map<number, number>();
  for (const [a, b] of edges.values()) {
    next.set(of[a] ?? 0, of[b] ?? 0);
    vertexOf.set(of[a] ?? 0, a);
  }
  const loops: number[][] = [];
  const seen = new Set<number>();
  for (const first of next.keys()) {
    const loop: number[] = [];
    for (
      const walk: { at: number | undefined } = { at: first };
      walk.at !== undefined && !seen.has(walk.at);
      walk.at = next.get(walk.at)
    ) {
      seen.add(walk.at);
      loop.push(vertexOf.get(walk.at) ?? 0);
    }
    if (loop.length > 2) loops.push(loop);
  }
  loops.sort((a, b) => b.length - a.length);
  const holes = loops.slice(1);
  if (holes.length === 0) return;
  const count = position.count;
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    const size = attribute.itemSize;
    const array = sameKind(attribute.array, (count + holes.length) * size);
    for (const i of indices(0, count))
      for (const c of indices(0, size)) array[i * size + c] = attribute.getComponent(i, c);
    holes.forEach((loop, h) => {
      for (const c of indices(0, size)) {
        const mean =
          name === "position"
            ? loop.reduce((sum, v) => sum + attribute.getComponent(v, c), 0) / loop.length
            : null;
        array[(count + h) * size + c] = mean ?? attribute.getComponent(loop[0] ?? 0, c);
      }
    });
    geometry.setAttribute(name, new THREE.BufferAttribute(array, size, attribute.normalized));
  }
  const triangles = Array.from({ length: index.count }, (_, i) => index.getX(i));
  holes.forEach((loop, h) => {
    loop.forEach((v, k) => {
      triangles.push(v, loop[(k + 1) % loop.length] ?? v, count + h);
    });
  });
  geometry.setIndex(triangles);
}

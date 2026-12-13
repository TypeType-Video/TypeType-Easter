import * as THREE from "three";
import { indices, range } from "../core/range";

const ROUNDS = 12;

export function welded(position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): {
  of: Int32Array;
  count: number;
} {
  const ids = new Map<string, number>();
  const of = new Int32Array(position.count);
  for (const i of indices(0, position.count)) {
    const key = `${position.getX(i).toFixed(5)},${position.getY(i).toFixed(5)},${position.getZ(i).toFixed(5)}`;
    const state = { id: ids.get(key) };
    if (state.id === undefined) {
      state.id = ids.size;
      ids.set(key, state.id);
    }
    of[i] = state.id;
  }
  return { of, count: ids.size };
}

export function smoothMask(geometry: THREE.BufferGeometry): void {
  const index = geometry.getIndex();
  const position = geometry.getAttribute("position");
  if (!index) return;
  const { of, count } = welded(position);
  const near: Set<number>[] = Array.from({ length: count }, () => new Set<number>());
  for (const t of range(0, index.count, 3)) {
    const a = of[index.getX(t)] ?? 0;
    const b = of[index.getX(t + 1)] ?? 0;
    const c = of[index.getX(t + 2)] ?? 0;
    near[a]?.add(b).add(c);
    near[b]?.add(a).add(c);
    near[c]?.add(a).add(b);
  }
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box) return;
  const axis = new THREE.Vector3((box.min.x + box.max.x) / 2, 0, box.min.z);
  const live = { at: new Float32Array(count * 3) };
  for (const i of indices(0, position.count))
    new THREE.Vector3().fromBufferAttribute(position, i).toArray(live.at, (of[i] ?? 0) * 3);
  const reach = new Float32Array(count);
  for (const id of indices(0, count))
    reach[id] = Math.hypot((live.at[id * 3] ?? 0) - axis.x, (live.at[id * 3 + 2] ?? 0) - axis.z);
  for (const _ of indices(0, ROUNDS)) {
    const next = new Float32Array(live.at);
    near.forEach((list, id) => {
      if (list.size === 0) return;
      for (const k of indices(0, 3)) {
        const held = { sum: 0 };
        for (const n of list) held.sum += live.at[n * 3 + k] ?? 0;
        next[id * 3 + k] = 0.5 * (live.at[id * 3 + k] ?? 0) + (0.5 * held.sum) / list.size;
      }
      const x = (next[id * 3] ?? 0) - axis.x;
      const z = (next[id * 3 + 2] ?? 0) - axis.z;
      const out = (reach[id] ?? 0) / Math.max(1e-6, Math.hypot(x, z));
      if (out > 1) {
        next[id * 3] = axis.x + x * out;
        next[id * 3 + 2] = axis.z + z * out;
      }
    });
    live.at = next;
  }
  for (const i of indices(0, position.count)) {
    const id = of[i] ?? 0;
    position.setXYZ(i, live.at[id * 3] ?? 0, live.at[id * 3 + 1] ?? 0, live.at[id * 3 + 2] ?? 0);
  }
  position.needsUpdate = true;
  outward(geometry, of, count, axis);
}

function outward(
  geometry: THREE.BufferGeometry,
  of: Int32Array,
  count: number,
  axis: THREE.Vector3,
): void {
  const index = geometry.getIndex();
  const position = geometry.getAttribute("position");
  if (!index) return;
  const sums = new Float32Array(count * 3);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const middle = new THREE.Vector3();
  for (const t of range(0, index.count, 3)) {
    const corners = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
    a.fromBufferAttribute(position, corners[0] ?? 0);
    b.fromBufferAttribute(position, corners[1] ?? 0);
    c.fromBufferAttribute(position, corners[2] ?? 0);
    middle.copy(a).add(b).add(c).divideScalar(3).sub(axis).setY(0);
    b.sub(a);
    c.sub(a);
    b.cross(c);
    if (b.dot(middle) < 0) {
      b.negate();
      index.setX(t + 1, corners[2] ?? 0);
      index.setX(t + 2, corners[1] ?? 0);
    }
    for (const v of corners) {
      const id = of[v] ?? 0;
      for (const k of indices(0, 3)) sums[id * 3 + k] = (sums[id * 3 + k] ?? 0) + b.getComponent(k);
    }
  }
  const normal = new Float32Array(position.count * 3);
  for (const i of indices(0, position.count))
    a.fromArray(sums, (of[i] ?? 0) * 3)
      .normalize()
      .toArray(normal, i * 3);
  geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  index.needsUpdate = true;
}

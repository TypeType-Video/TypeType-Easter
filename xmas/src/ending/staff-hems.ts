import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { indices, range } from "../core/range";

const PASSES = 60;
const REACH = 5;
const ROLL = 0.0042;
const SIDES = 6;
const WAIST = 1.25;

type Loop = readonly number[];

function rims(index: ArrayLike<number>): Loop[] {
  const edges = new Map<string, [number, number]>();
  for (const t of range(0, index.length / 3))
    for (const k of [0, 1, 2]) {
      const a = index[t * 3 + k] ?? 0;
      const b = index[t * 3 + ((k + 1) % 3)] ?? 0;
      const back = `${b},${a}`;
      if (edges.has(back)) edges.delete(back);
      else edges.set(`${a},${b}`, [a, b]);
    }
  const next = new Map([...edges.values()]);
  const loops: Loop[] = [];
  for (const start of [...next.keys()]) {
    const loop: number[] = [];
    for (const walk = { at: next.has(start) ? start : -1 }; walk.at >= 0; ) {
      const to = next.get(walk.at);
      next.delete(walk.at);
      loop.push(walk.at);
      walk.at = to !== undefined && next.has(to) ? to : -1;
    }
    if (loop.length > 12) loops.push(loop);
  }
  return loops;
}

function friends(index: ArrayLike<number>, count: number): Set<number>[] {
  const near = Array.from({ length: count }, () => new Set<number>());
  for (const t of range(0, index.length / 3))
    for (const k of [0, 1, 2]) {
      const a = index[t * 3 + k] ?? 0;
      const b = index[t * 3 + ((k + 1) % 3)] ?? 0;
      near[a]?.add(b);
      near[b]?.add(a);
    }
  return near;
}

function straighten(points: THREE.Vector3[], loop: Loop): void {
  const n = loop.length;
  const at = loop.map((i) => points[i] ?? new THREE.Vector3());
  for (const pass of range(0, PASSES)) {
    const was = at.map((p) => p.clone());
    const pull = pass % 2 ? -0.51 : 0.5;
    at.forEach((p, k) => {
      const a = was[(k + n - 1) % n];
      const b = was[(k + 1) % n];
      if (!a || !b) return;
      p.x += pull * ((a.x + b.x) / 2 - p.x);
      p.y += pull * ((a.y + b.y) / 2 - p.y);
      p.z += pull * ((a.z + b.z) / 2 - p.z);
    });
  }
}

function settle(points: THREE.Vector3[], near: Set<number>[], rim: ReadonlySet<number>): void {
  const ring = new Map<number, number>([...rim].map((i) => [i, 0]));
  for (const far of range(1, REACH + 1))
    for (const [i, d] of [...ring])
      if (d === far - 1) for (const j of near[i] ?? []) if (!ring.has(j)) ring.set(j, far);
  const mean = new THREE.Vector3();
  for (const _ of range(0, 14))
    for (const [i, d] of ring) {
      const own = points[i];
      if (d === 0 || !own) continue;
      mean.set(0, 0, 0);
      const list = near[i] ?? new Set<number>();
      for (const j of list) mean.add(points[j] ?? own);
      own.lerp(mean.divideScalar(Math.max(1, list.size)), 0.5 * (1 - d / (REACH + 1)));
    }
}

export function hem(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geometry.clone();
  for (const name of ["normal", "uv", "color", "tangent"]) g.deleteAttribute(name);
  const whole = mergeVertices(g, 1e-5);
  const index = whole.index;
  if (!index) return geometry;
  const at = whole.getAttribute("position");
  const points = Array.from(indices(0, at.count), (i) =>
    new THREE.Vector3().fromBufferAttribute(at, i),
  );
  const loops = rims(index.array);
  const near = friends(index.array, at.count);
  for (const loop of loops) straighten(points, loop);
  settle(points, near, new Set(loops.flat()));
  points.forEach((p, i) => {
    at.setXYZ(i, p.x, p.y, p.z);
  });
  whole.computeVertexNormals();
  whole.computeBoundingBox();
  const top = whole.boundingBox?.max.y ?? 0;
  const tucked = (loop: Loop): boolean => top < WAIST && loop.every((i) => at.getY(i) > top - 0.12);
  return roll(
    whole,
    loops.filter((loop) => !tucked(loop)),
  );
}

function roll(g: THREE.BufferGeometry, loops: readonly Loop[]): THREE.BufferGeometry {
  const at = g.getAttribute("position");
  const normal = g.getAttribute("normal");
  const joints = g.getAttribute("skinIndex");
  const weights = g.getAttribute("skinWeight");
  const spots = Array.from(at.array);
  const ways = Array.from(normal.array);
  const bones = Array.from(joints.array);
  const pulls = Array.from(weights.array);
  const faces = Array.from(g.index?.array ?? []);
  const here = new THREE.Vector3();
  const out = new THREE.Vector3();
  const along = new THREE.Vector3();
  const across = new THREE.Vector3();
  const way = new THREE.Vector3();
  for (const loop of loops) {
    const first = spots.length / 3;
    const n = loop.length;
    loop.forEach((i, k) => {
      here.fromBufferAttribute(at, i);
      out.fromBufferAttribute(normal, i);
      along
        .fromBufferAttribute(at, loop[(k + 1) % n] ?? i)
        .sub(across.fromBufferAttribute(at, loop[(k + n - 1) % n] ?? i))
        .normalize();
      across.crossVectors(along, out).normalize();
      for (const s of range(0, SIDES)) {
        const a = (s / SIDES) * Math.PI * 2;
        way.copy(out).multiplyScalar(Math.cos(a)).addScaledVector(across, Math.sin(a));
        spots.push(
          here.x + way.x * ROLL + out.x * 0.002,
          here.y + way.y * ROLL + out.y * 0.002,
          here.z + way.z * ROLL + out.z * 0.002,
        );
        ways.push(way.x, way.y, way.z);
        for (const c of [0, 1, 2, 3]) {
          bones.push(joints.getComponent(i, c));
          pulls.push(weights.getComponent(i, c));
        }
        const a0 = first + k * SIDES + s;
        const a1 = first + k * SIDES + ((s + 1) % SIDES);
        const b0 = first + ((k + 1) % n) * SIDES + s;
        const b1 = first + ((k + 1) % n) * SIDES + ((s + 1) % SIDES);
        faces.push(a0, a1, b0, a1, b1, b0);
      }
    });
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
  made.setAttribute("normal", new THREE.Float32BufferAttribute(ways, 3));
  made.setAttribute("skinIndex", new THREE.Uint8BufferAttribute(bones, 4));
  made.setAttribute("skinWeight", new THREE.Float32BufferAttribute(pulls, 4));
  made.setIndex(faces);
  return made;
}

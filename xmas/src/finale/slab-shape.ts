import * as THREE from "three";
import { range } from "../core/range";

const THICK = 0.21;
const JITTER = 0.34;
const CUTS = 3;
const ROUGH = 0.09;

export type Slabs = {
  readonly geometry: THREE.BufferGeometry;
  readonly owner: Int32Array;
  readonly pivots: readonly THREE.Vector3[];
  readonly sizes: readonly number[];
};

type P = readonly [number, number];

export function chance(a: number, b: number, c = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

function group(cols: number, rows: number): { owner: Int32Array; count: number } {
  const owner = new Int32Array(cols * rows).fill(-1);
  const state = { count: 0 };
  for (const r of range(0, rows))
    for (const c of range(0, cols)) {
      if ((owner[r * cols + c] ?? 0) >= 0) continue;
      const wide = 1 + Math.floor(chance(r, c, 1) * 2.9);
      const long = 1 + Math.floor(chance(r, c, 2) * 2.6);
      for (const j of range(0, long))
        for (const i of range(0, wide)) {
          const ragged = i + j > 1 && chance(r + j, c + i, 3) < 0.35;
          if (c + i >= cols || r + j >= rows || ragged) continue;
          const cell = (r + j) * cols + c + i;
          if ((owner[cell] ?? 0) < 0) owner[cell] = state.count;
        }
      state.count += 1;
    }
  return { owner, count: state.count };
}

export function breakFloor(
  cols: number,
  rows: number,
  tile: number,
  left: number,
  start: number,
): Slabs {
  const { owner, count } = group(cols, rows);
  const corner = (c: number, r: number): P => {
    const edge = c === 0 || c === cols;
    const ends = r === 0 || r === rows;
    return [
      left + tile * (c + (edge ? 0 : (chance(c, r, 4) - 0.5) * 2 * JITTER)),
      start - tile * (r + (ends ? 0 : (chance(c, r, 5) - 0.5) * 2 * JITTER)),
    ];
  };
  const side = (a: P, b: P, key: number, flat: boolean): P[] =>
    range(0, CUTS).map((k) => {
      const t = k / CUTS;
      const off = flat || k === 0 ? 0 : (chance(key, k, 6) - 0.5) * 2 * ROUGH;
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
      const l = Math.hypot(dx, dz) || 1;
      return [a[0] + dx * t - (dz / l) * off, a[1] + dz * t + (dx / l) * off];
    });
  const line = (c: number, r: number, down: boolean): P[] => {
    const to = down ? corner(c, r + 1) : corner(c + 1, r);
    const flat = down ? c === 0 || c === cols : r === 0 || r === rows;
    return [...side(corner(c, r), to, (r * 64 + c) * 2 + (down ? 1 : 0), flat), to];
  };
  const pivots = range(0, count).map(() => new THREE.Vector3());
  const sizes = range(0, count).map(() => 0);
  for (const r of range(0, rows))
    for (const c of range(0, cols)) {
      const id = owner[r * cols + c] ?? 0;
      pivots[id]?.add(new THREE.Vector3(left + tile * (c + 0.5), 0, start - tile * (r + 0.5)));
      sizes[id] = (sizes[id] ?? 0) + 1;
    }
  pivots.forEach((p, id) => {
    p.divideScalar(Math.max(1, sizes[id] ?? 1)).setY(-THICK / 2);
  });
  const spots: number[] = [];
  const maps: number[] = [];
  const ids: number[] = [];
  const raw: number[] = [];
  const push = (id: number, x: number, y: number, z: number, rough: number): void => {
    const p = pivots[id];
    if (!p) return;
    spots.push(x - p.x, y - p.y, z - p.z);
    maps.push((x + 2.2) / 3, rough > 0 ? (z + y * 1.7) / 3 : -z / 3);
    ids.push(id);
    raw.push(rough);
  };
  for (const r of range(0, rows))
    for (const c of range(0, cols)) {
      const id = owner[r * cols + c] ?? 0;
      const rims = [
        { line: line(c, r, false).reverse(), other: r > 0 ? owner[(r - 1) * cols + c] : -1 },
        { line: line(c, r, true), other: c > 0 ? owner[r * cols + c - 1] : -1 },
        { line: line(c, r + 1, false), other: r + 1 < rows ? owner[(r + 1) * cols + c] : -1 },
        {
          line: line(c + 1, r, true).reverse(),
          other: c + 1 < cols ? owner[r * cols + c + 1] : -1,
        },
      ];
      const ring = rims.flatMap((e) => e.line.slice(0, -1));
      const mid = ring.reduce(
        ([x, z], p) => [x + p[0] / ring.length, z + p[1] / ring.length],
        [0, 0],
      );
      const [mx = 0, mz = 0] = mid;
      const deep = (x: number, z: number): number => -THICK - 0.07 * chance(x * 3, z * 3, 8);
      ring.forEach((a, k) => {
        const b = ring[(k + 1) % ring.length] ?? a;
        push(id, mx, 0, mz, 0);
        push(id, b[0], 0, b[1], 0);
        push(id, a[0], 0, a[1], 0);
        push(id, mx, deep(mx, mz), mz, 1);
        push(id, a[0], deep(a[0], a[1]), a[1], 1);
        push(id, b[0], deep(b[0], b[1]), b[1], 1);
      });
      for (const rim of rims) {
        if (rim.other === id) continue;
        rim.line.slice(0, -1).forEach((a, k) => {
          const b = rim.line[k + 1] ?? a;
          const bulge = (p: P): P => {
            const n = (chance(p[0] * 5, p[1] * 5, 9) - 0.35) * 0.07;
            const l = Math.hypot(p[0] - mx, p[1] - mz) || 1;
            return [p[0] + ((p[0] - mx) / l) * n, p[1] + ((p[1] - mz) / l) * n];
          };
          const rows3: [P, P, number, number][] = [
            [a, b, 0, 0],
            [bulge(a), bulge(b), -0.1, -0.1],
            [a, b, deep(a[0], a[1]), deep(b[0], b[1])],
          ];
          rows3.slice(0, -1).forEach(([p, q, py, qy], j) => {
            const under = rows3[j + 1];
            if (!under) return;
            const [s, t, sy, ty] = under;
            push(id, p[0], py, p[1], 1);
            push(id, s[0], sy, s[1], 1);
            push(id, q[0], qy, q[1], 1);
            push(id, q[0], qy, q[1], 1);
            push(id, s[0], sy, s[1], 1);
            push(id, t[0], ty, t[1], 1);
          });
        });
      }
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(maps, 2));
  geometry.setAttribute("aSlab", new THREE.Float32BufferAttribute(ids, 1));
  geometry.setAttribute("aRaw", new THREE.Float32BufferAttribute(raw, 1));
  geometry.computeVertexNormals();
  return { geometry, owner, pivots, sizes };
}

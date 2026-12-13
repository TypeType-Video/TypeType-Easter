import * as THREE from "three";
import { indices } from "../core/range";
import type { Pile } from "./pile";

type Spot = { x: number; z: number; ry?: number; s?: number };
const flat = (points: [number, number][], deep: number): THREE.BufferGeometry =>
  new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), {
    depth: deep,
    bevelEnabled: false,
  }).translate(0, 0, -deep / 2);

export const starShape = (R: number, r: number, deep: number): THREE.BufferGeometry =>
  flat(
    Array.from({ length: 10 }, (_, i): [number, number] => {
      const a = Math.PI / 2 + (i / 10) * Math.PI * 2;
      const k = i % 2 ? r : R;
      return [Math.cos(a) * k, Math.sin(a) * k];
    }),
    deep,
  );
export function moonShape(R: number, deep: number): THREE.BufferGeometry {
  const out: [number, number][] = [];
  for (const i of indices(0, 22 + 1)) {
    const a = 0.9 + (i / 22) * 4.5;
    out.push([Math.cos(a) * R, Math.sin(a) * R]);
  }
  for (const at = { i: 22 }; at.i >= 0; at.i -= 1) {
    const a = 1.12 + (at.i / 22) * 4.06;
    out.push([Math.cos(a) * R * 0.74 + R * 0.3, Math.sin(a) * R * 0.86]);
  }
  return flat(out, deep);
}

export function house(p: Pile, at: Spot, wall: string, roof: string, door: string): void {
  p.place(at.x, 0, at.z, at.ry ?? 0, at.s ?? 1);
  p.box(wall, [3.2, 2.5, 2.8], [0, 1.25, 0], undefined, 0.04);
  p.add(
    flat(
      [
        [-2.05, 0],
        [2.05, 0],
        [0, 2.1],
      ],
      3.3,
    ),
    roof,
    [0, 2.42, 0],
  );
  p.box(door, [0.8, 1.45, 0.1], [0, 0.72, 1.42], undefined, 0.03).ball(
    "#ffd21f",
    0.055,
    [0.26, 0.72, 1.5],
  );
  p.box("#a0603a", [0.46, 1.3, 0.46], [0.95, 3.75, -0.4], undefined, 0.03);
  for (const x of [-1.04, 1.04]) {
    p.shine(true).box("#ffd24a", [0.68, 0.7, 0.06], [x, 1.5, 1.4], undefined, 0.01).shine(false);
    p.box("#fffaf0", [0.84, 0.08, 0.1], [x, 1.89, 1.43])
      .box("#fffaf0", [0.84, 0.08, 0.1], [x, 1.11, 1.43])
      .box("#fffaf0", [0.06, 0.74, 0.1], [x, 1.5, 1.44])
      .box("#fffaf0", [0.7, 0.06, 0.1], [x, 1.5, 1.44]);
    for (const d of [-1, 1]) p.box("#fffaf0", [0.08, 0.84, 0.1], [x + d * 0.38, 1.5, 1.43]);
  }
  p.shine(true)
    .tube("#ffd24a", 0.3, 0.08, [0, 3.35, 1.66], [Math.PI / 2, 0, 0])
    .shine(false);
  const curl: THREE.Vector3[] = [];
  for (const i of indices(0, 40)) {
    const t = i / 39;
    const a = t * 15;
    curl.push(
      new THREE.Vector3(
        0.95 + Math.cos(a) * (0.1 + t * 0.42) + t * 0.5,
        4.5 + t * 2.6,
        -0.4 + Math.sin(a) * 0.12,
      ),
    );
  }
  p.add(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curl), 90, 0.05, 6),
    "#9fb0c8",
    [0, 0, 0],
  );
}

export function tree(p: Pile, at: Spot, h: number, inks: readonly string[]): void {
  p.place(at.x, 0, at.z, at.ry ?? 0, h);
  p.tube("#8d5a35", 0.055, 0.24, [0, 0.12, 0], undefined, 0.045, 10);
  [
    [0.4, 0.31, 0.44],
    [0.63, 0.245, 0.38],
    [0.84, 0.17, 0.34],
  ].forEach(([y = 0, r = 0, t = 0], i) => {
    const g = new THREE.ConeGeometry(r, t, 22, 1);
    const q = g.getAttribute("position");
    for (const k of indices(0, q.count))
      if (q.getY(k) < 0 && Math.hypot(q.getX(k), q.getZ(k)) > 0.01) {
        const a = Math.atan2(q.getZ(k), q.getX(k));
        const w = 1 + 0.11 * Math.cos(a * 11);
        q.setX(k, q.getX(k) * w);
        q.setZ(k, q.getZ(k) * w);
        q.setY(k, q.getY(k) - 0.022 * Math.cos(a * 11));
      }
    g.computeVertexNormals();
    p.add(g, inks[i % inks.length] ?? "#36a64a", [0, y, 0]);
  });
}
export function snowman(p: Pile, at: Spot, hat: string, scarf: string): void {
  p.place(at.x, 0, at.z, at.ry ?? 0, at.s ?? 1);
  p.ball("#f2f8ff", 0.56, [0, 0.5, 0])
    .ball("#f2f8ff", 0.4, [0, 1.22, 0])
    .ball("#f2f8ff", 0.29, [0, 1.76, 0]);
  p.add(new THREE.ConeGeometry(0.06, 0.34, 10), "#ff8a1f", [0, 1.75, 0.4], [Math.PI / 2, 0, 0]);
  for (const x of [-0.1, 0.1]) p.ball("#3a3640", 0.035, [x, 1.85, 0.26]);
  for (const i of indices(0, 5)) {
    const a = -0.5 + i * 0.25;
    p.ball("#3a3640", 0.02, [Math.sin(a) * 0.16, 1.635 + Math.abs(a) * 0.08, 0.255]);
  }
  for (const y of [1.05, 1.22, 1.4])
    p.ball("#3a3640", 0.035, [0, y, 0.385 - Math.abs(y - 1.22) * 0.2]);
  p.tube(hat, 0.34, 0.05, [0, 2, 0]).tube(hat, 0.22, 0.36, [0, 2.2, 0], undefined, 0.2);
  p.add(new THREE.TorusGeometry(0.28, 0.07, 8, 22), scarf, [0, 1.5, 0], [Math.PI / 2, 0, 0]).box(
    scarf,
    [0.14, 0.5, 0.06],
    [0.2, 1.24, 0.34],
    [-0.12, 0, 0.14],
    0.02,
  );
  for (const d of [-1, 1]) {
    p.tube("#8d5a35", 0.022, 0.85, [d * 0.68, 1.5, 0], [0, 0, -d * 0.9], 0.014, 7);
    for (const t of [-0.4, 0.5])
      p.tube("#8d5a35", 0.013, 0.24, [d * 1.02, 1.8, 0], [0, 0, -d * 0.9 + t], 0.01, 6);
  }
}
export function candy(p: Pile, at: Spot, h: number, ink: string): void {
  p.place(at.x, 0, at.z, at.ry ?? 0, 1);
  const r = h * 0.16;
  const n = 15;
  for (const i of indices(0, n)) {
    const c = i % 2 ? "#fffaf2" : ink;
    if (i < 9)
      p.tube(
        c,
        h * 0.042,
        (h * 0.8) / 9 + 0.005,
        [0, (h * 0.8 * (i + 0.5)) / 9, 0],
        undefined,
        undefined,
        12,
      );
    else {
      const a = ((i - 9) / 6) * Math.PI;
      p.add(
        new THREE.TorusGeometry(r, h * 0.042, 10, 5, Math.PI / 6),
        c,
        [r, h * 0.8, 0],
        [0, 0, Math.PI - a - Math.PI / 6],
      );
    }
  }
}
export function parcel(p: Pile, at: Spot, size: number, ink: string, band: string): void {
  p.place(at.x, 0, at.z, at.ry ?? 0, size);
  p.box(ink, [1, 0.82, 1], [0, 0.41, 0], undefined, 0.02)
    .box(band, [1.04, 0.84, 0.17], [0, 0.41, 0], undefined, 0.01)
    .box(band, [0.17, 0.84, 1.04], [0, 0.41, 0], undefined, 0.01);
  for (const d of [-1, 1])
    p.add(
      new THREE.TorusGeometry(0.15, 0.05, 8, 18),
      band,
      [d * 0.15, 0.95, 0],
      [0, 0.3 * d, d * 0.5],
    );
}

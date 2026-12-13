import * as THREE from "three";
import { seeded } from "../core/random";
import { indices } from "../core/range";
import { cake } from "./feast-cake";
import { house } from "./feast-house";
import { ball, drum } from "./feast-shapes";
import type { P, Round } from "./feast-size";
import { candles, canes, cookies } from "./feast-sweets";
import { pick } from "./pick";
import { pile } from "./pile";

export function makeThings(): {
  things: P;
  rounds: Round[];
  boxes: [number, number, number, number][];
} {
  const p = pile();
  const rounds: Round[] = [{ x: -16.5, z: -24, r: 11.1, h: 2 }];
  const boxes: [number, number, number, number][] = [];
  const rand = seeded(21);
  cake(p);
  candles(p, rounds);
  canes(p, rounds);
  house(p);
  cookies(p);
  rounds.push({ x: 17, z: -24, r: 6.6, h: 12 });
  for (const [x, z, r] of [
    [-13, 2.5, 3.7],
    [-20, 5.5, 4.3],
    [-18.6, -4.2, 3.9],
    [21, -38, 4.1],
    [-21.5, -40, 4],
  ] as const) {
    p.place(x, 0, z, x);
    ball(p, "#ff8a1f", r, [0, r * 0.86, 0], [1, 0.88, 1]);
    p.add(
      new THREE.TorusGeometry(r * 0.12, r * 0.05, 8, 12),
      "#4d7a2c",
      [0, r * 1.72, 0],
      [Math.PI / 2, 0, 0],
    );
    p.add(
      new THREE.SphereGeometry(r * 0.5, 18, 8),
      "#3fae4b",
      [r * 0.48, r * 1.83, 0],
      [0, 0.3, 0.18],
      [1, 0.07, 0.42],
    );
    rounds.push({ x, z, r: r * 0.93, h: r * 1.7 });
  }

  for (const [x, z, r, ink] of [
    [-20, -56, 3.7, "#2f63c8"],
    [20.5, -58, 4.2, "#d32432"],
    [8.6, -78, 2.9, "#8e5bd0"],
  ] as const) {
    p.place(x, 0, z, z);
    ball(p, ink, r, [0, r, 0]);
    p.add(
      new THREE.TorusGeometry(r * 1.0, r * 0.045, 8, 60),
      "#fff3d0",
      [0, r, 0],
      [1.25, 0.2, 0],
    ).add(
      new THREE.TorusGeometry(r * 0.93, r * 0.035, 8, 60),
      "#fff3d0",
      [0, r * 1.32, 0],
      [1.3, 0.16, 0],
    );
    p.add(
      new THREE.CylinderGeometry(r * 0.24, r * 0.27, r * 0.3, 24),
      "#e3b23c",
      [r * 0.72, r * 1.74, 0],
      [0, 0, -0.78],
    ).add(
      new THREE.TorusGeometry(r * 0.17, r * 0.035, 8, 24),
      "#e3b23c",
      [r * 0.95, r * 1.97, 0],
      [0, 0.7, 0],
    );
    rounds.push({ x, z, r: r * 0.92, h: r * 2 });
  }

  for (const [x, z, ry, ink, band] of [
    [13.2, -12.6, 0.35, "#3f8fe6", "#fff3d0"],
    [-8.4, -71, -0.6, "#e8413c", "#ffd35a"],
    [14.5, -86, 1.1, "#3fae6b", "#fff3d0"],
  ] as const) {
    p.place(x, 0, z, ry);
    drum(p, ink, 1.5, 4.2, [0, 1.5, 0], [0, 0, Math.PI / 2]);
    for (const b of [-1.2, 0, 1.2]) drum(p, band, 1.54, 0.42, [b, 1.5, 0], [0, 0, Math.PI / 2]);
    for (const s of [-1, 1])
      p.add(
        new THREE.ConeGeometry(1.75, 2.1, 30, 1),
        ink,
        [s * 3, 1.5, 0],
        [0, 0, (s * Math.PI) / 2],
      );
    for (const s of [-2.6, -0.9, 0.9, 2.6])
      rounds.push({ x: x + Math.cos(ry) * s, z: z - Math.sin(ry) * s, r: 1.5, h: 2.6 });
  }
  p.place(-9.4, 0, -84, 0.8);
  drum(p, "#c99a62", 1.5, 3.6, [0, 1.5, 0], [0, 0, Math.PI / 2], 1.3);
  p.add(
    new THREE.SphereGeometry(2, 30, 18),
    "#c99a62",
    [2.3, 1.75, 0],
    undefined,
    [0.75, 0.95, 0.95],
  );
  rounds.push({ x: -9.4, z: -84, r: 2, h: 3 });
  for (const [x, z, r] of [
    [8.2, -33, 1.7],
    [10.8, -31.4, 1.5],
    [-5.8, -30, 1.3],
  ] as const) {
    p.place(x, 0, z, x * 2);
    ball(p, "#a8703c", r, [0, r * 0.84, 0], [1.15, 0.9, 0.95]);
    p.add(
      new THREE.TorusGeometry(r * 1.03, r * 0.09, 8, 40),
      "#7a4a22",
      [0, r * 0.84, 0],
      [0.1, 0, 0],
      [1.14, 0.9, 1],
    );
    for (const i of indices(0, 5))
      p.add(
        new THREE.TorusGeometry(r * (0.95 - i * 0.07), r * 0.035, 6, 26, 2),
        "#7a4a22",
        [0, r * 0.84, 0],
        [0.5 + i * 0.55, i, i * 1.3],
        [1.14, 0.9, 0.97],
      );
    rounds.push({ x, z, r: r * 1.05, h: r * 1.6 });
  }

  p.place(-3.6, 0, -24, 0.06);
  p.box("#c3cddd", [0.95, 0.36, 13], [0, 0.3, 5.2], undefined, 0.17)
    .box("#c3cddd", [0.6, 0.36, 4], [0, 0.45, -2.9], undefined, 0.17)
    .box("#c3cddd", [2.8, 0.36, 2.4], [0, 0.55, -5.6], undefined, 0.17);
  for (const t of [-1.15, -0.385, 0.385, 1.15])
    p.box("#c3cddd", [0.42, 0.34, 4.4], [t, 0.5, -8.6], [0.03, 0, 0], 0.15);
  boxes.push([-5.7, -35, -2.2, -28.4], [-4.1, -28.4, -2.6, -12.4]);

  for (const [x, z, s, ry] of [
    [-2.6, -97, 1.9, 0.5],
    [-5, -95.4, 1.9, -0.3],
    [5.4, -93, 1.7, 0.9],
    [4.6, -103.5, 1.5, 0.2],
  ] as const) {
    p.place(x, 0, z, ry);
    p.box("#fffdf6", [s, s, s], [0, s / 2, 0], undefined, 0.16);
    rounds.push({ x, z, r: s * 0.62, h: s });
  }
  for (const i of indices(0, 60)) {
    const x = (rand() - 0.5) * 44;
    const z = 8 - rand() * 108;
    const k = 0.1 + rand() ** 3 * 0.34;
    p.place(x, 0, z, rand() * 6);
    p.add(
      new THREE.IcosahedronGeometry(k, 1),
      pick(["#d9964a", "#8a4726", "#fff1d8", "#e8413c"], i % 4),
      [0, k * 0.6, 0],
    );
  }
  return { things: p, rounds, boxes };
}

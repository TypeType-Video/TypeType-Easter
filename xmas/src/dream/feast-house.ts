import * as THREE from "three";
import { indices } from "../core/range";
import { ball } from "./feast-shapes";
import type { P } from "./feast-size";
import { pick } from "./pick";

export function house(p: P): void {
  p.place(17, 0, -24, -1.2);
  const wall = "#b5713a";
  const ice = "#fff8ee";
  p.box(wall, [9, 7, 8], [0, 3.5, 0], undefined, 0.2);
  const g = new THREE.Shape();
  g.moveTo(-4.5, 0);
  g.lineTo(4.5, 0);
  g.lineTo(0, 5.2);
  g.closePath();
  p.add(new THREE.ExtrudeGeometry(g, { depth: 8, bevelEnabled: false }), wall, [0, 7, -4]);
  for (const s of [-1, 1]) {
    p.box("#8a4726", [7.6, 0.6, 9.6], [s * 2.55, 9.55, 0], [0, 0, -s * 0.858], 0.2);
    p.box(ice, [7.7, 0.3, 9.9], [s * 2.75, 9.95, 0], [0, 0, -s * 0.858], 0.14);
    for (const i of indices(0, 3))
      for (const k of indices(0, 5))
        ball(
          p,
          pick(["#e8413c", "#3fae6b", "#f7b32b", "#3f8fe6", "#f277a6"], (i * 2 + k) % 5),
          0.5,
          [s * (1.3 + i * 1.7), 11.35 - i * 1.97, -3.8 + k * 1.9],
        );
    for (const k of indices(0, 11))
      p.add(
        new THREE.ConeGeometry(0.3, 1 + (k % 3) * 0.6, 10),
        ice,
        [s * 5.35, 6.35 - (k % 3) * 0.3, -4.6 + k * 0.92],
        [Math.PI, 0, 0],
      );
  }
  p.shine(true).box("#ffcf5e", [2, 3.3, 0.3], [0, 1.75, 4], undefined, 0.1);
  for (const s of [-1, 1])
    p.box("#ffcf5e", [1.5, 1.5, 0.3], [s * 2.8, 4.1, 4], undefined, 0.1).box(
      "#ffcf5e",
      [0.3, 1.9, 1.9],
      [s * 4.5, 3.8, 0],
      undefined,
      0.1,
    );
  p.tube("#ffcf5e", 0.8, 0.3, [0, 9, 4], [Math.PI / 2, 0, 0], 0.8, 24);
  p.shine(false);
  const rim = (w: number, h: number, x: number, y: number): void => {
    for (const d of [-1, 1])
      p.box(ice, [0.26, h + 0.4, 0.5], [x + (d * w) / 2, y, 4.05], undefined, 0.12).box(
        ice,
        [w + 0.4, 0.26, 0.5],
        [x, y + (d * h) / 2, 4.05],
        undefined,
        0.12,
      );
  };
  rim(2.2, 3.4, 0, 1.75);
  rim(1.6, 1.6, -2.8, 4.1);
  rim(1.6, 1.6, 2.8, 4.1);
  for (const s of [-1, 1])
    for (const d of [-1, 1])
      for (const i of indices(0, 8))
        ball(p, i % 2 ? "#e8413c" : ice, 0.36, [s * 4.5, 0.4 + i * 0.9, d * 4]);
  p.box(wall, [1.7, 4, 1.7], [2.6, 11, -2], undefined, 0.15).box(
    ice,
    [2.1, 0.6, 2.1],
    [2.6, 13, -2],
    undefined,
    0.25,
  );
}

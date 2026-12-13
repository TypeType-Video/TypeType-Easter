import * as THREE from "three";
import { indices } from "../core/range";
import { PRIMARY } from "./nursery-size";
import { pick } from "./pick";
import type { Pile } from "./pile";
import type { Solid } from "./solids";

export function buildPlayground(toy: Pile, solids: Solid[]) {
  toy.place(-1.9, 0, -15.2, 0.3);
  for (const [x, y, z, c, s] of [
    [-0.5, 0.13, 0, 0, 0.26],
    [0, 0.13, 0, 1, 0.26],
    [0.5, 0.13, 0, 2, 0.26],
    [-0.25, 0.39, 0, 3, 0.26],
    [0.25, 0.39, 0, 4, 0.26],
    [0, 0.65, 0, 5, 0.26],
  ] as const)
    toy.box(pick(PRIMARY, c), [s, s, s], [x, y, z], [0, x * 0.3, 0], 0.02);
  toy.add(new THREE.ConeGeometry(0.19, 0.28, 4), "#ef4b45", [0, 0.92, 0], [0, 0.785, 0]);
  toy
    .tube("#ffc531", 0.1, 0.5, [-0.9, 0.25, 0.1])
    .add(new THREE.ConeGeometry(0.14, 0.22, 20), "#3f8fe6", [-0.9, 0.61, 0.1]);
  toy
    .tube("#4fb860", 0.1, 0.5, [0.9, 0.25, 0.1])
    .add(new THREE.ConeGeometry(0.14, 0.22, 20), "#ff7fb2", [0.9, 0.61, 0.1]);
  solids.push({ box: [-2.95, -15.6, -0.85, -14.8] });
  toy.place(6.6, 0, -9.6, 0.2);
  for (const d of [-1, 1]) {
    toy.tube("#3f8fe6", 0.035, 1.7, [d * 0.32, 0.85, -0.9]);
    toy.box("#ffc531", [0.05, 0.14, 2.25], [d * 0.26, 0.78, 0.14], [0.6, 0, 0], 0.02);
  }
  toy
    .box("#ef4b45", [0.5, 0.03, 2.25], [0, 0.72, 0.14], [0.6, 0, 0], 0.01)
    .box("#ffc531", [0.62, 0.05, 0.45], [0, 1.36, -0.98]);
  for (const i of indices(0, 5))
    toy.tube("#4fb860", 0.02, 0.6, [0, 0.22 + i * 0.25, -1.24], [0, 0, Math.PI / 2]);
  for (const d of [-1, 1]) toy.tube("#4fb860", 0.028, 1.75, [d * 0.3, 0.87, -1.24]);
  solids.push({ box: [6.1, -10.95, 7.1, -8.4] });
  toy.place(4.4, 0, -16.8);
  for (const i of indices(0, 26)) {
    const a = (i / 26) * 6.283;
    toy.box(
      pick(PRIMARY, i % 3),
      [0.36, 0.42, 0.16],
      [Math.cos(a) * 1.42, 0.21, Math.sin(a) * 1.42],
      [0, -a + 1.571, 0],
      0.06,
    );
  }
  solids.push({ disc: [4.4, -16.8, 1.5] });
}
export function seatBear(toy: Pile, solids: Solid[]) {
  toy.place(2.9, 0, -8.1, -0.9);
  toy
    .ball("#f0d3a0", 0.25, [0, 0.6, 0], [0.8, 0.82, 1.5])
    .box("#f0d3a0", [0.15, 0.42, 0.2], [0, 0.86, -0.33], [0.5, 0, 0], 0.06)
    .box("#f0d3a0", [0.15, 0.17, 0.34], [0, 1.05, -0.5], [-0.2, 0, 0], 0.06)
    .box("#ef4b45", [0.05, 0.34, 0.12], [0, 0.97, -0.24], [0.5, 0, 0], 0.02)
    .box("#ef4b45", [0.34, 0.06, 0.32], [0, 0.81, 0.03], undefined, 0.03)
    .box("#ef4b45", [0.05, 0.34, 0.06], [0, 0.6, 0.42], [0.4, 0, 0], 0.02);
  for (const x of [-0.14, 0.14]) {
    for (const z of [-0.24, 0.26])
      toy.tube("#f0d3a0", 0.032, 0.48, [x, 0.3, z], [z > 0 ? -0.18 : 0.18, 0, 0]);
    toy.add(
      new THREE.TorusGeometry(1.05, 0.026, 8, 30, 1.15).rotateZ(-Math.PI / 2 - 0.575),
      "#3f8fe6",
      [x, 1.08, 0],
      [0, Math.PI / 2, 0],
    );
  }
  toy.tube("#3f8fe6", 0.018, 0.36, [0, 0.93, -0.36], [0, 0, Math.PI / 2]);
  solids.push({ disc: [2.9, -8.1, 0.45] });
}
export function pitchTent(toy: Pile, solids: Solid[]) {
  toy.place(-6.7, 0, -20.2, 0.6);
  for (const i of indices(0, 6)) {
    const a = i * 1.047;
    if (i !== 1) {
      const s = new THREE.BufferGeometry();
      const b = a + 1.047;
      const P = (t: number, r: number, y: number): number[] => [
        Math.sin(t) * r,
        y,
        Math.cos(t) * r,
      ];
      s.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(
          [
            ...P(a, 1.15, 0),
            ...P(b, 1.15, 0),
            ...P(a, 0.12, 2.1),
            ...P(b, 1.15, 0),
            ...P(a, 1.15, 0),
            ...P(a, 0.12, 2.1),
          ],
          3,
        ),
      );
      s.computeVertexNormals();
      toy.add(s, pick(PRIMARY, (i * 2) % 6), [0, 0, 0]);
    }
    toy.tube(
      "#e8d2a8",
      0.022,
      2.5,
      [Math.sin(a) * 0.56, 1.2, Math.cos(a) * 0.56],
      [-Math.cos(a) * 0.455, 0, Math.sin(a) * 0.455],
    );
  }
  for (const i of indices(0, 3))
    toy.ball(
      pick(PRIMARY, (i + 3) % 7),
      0.26,
      [-0.3 + i * 0.3, 0.12, -0.1 + (i % 2) * 0.25],
      [1, 0.45, 1],
    );
  solids.push({ disc: [-6.7, -20.2, 1.15] });
}

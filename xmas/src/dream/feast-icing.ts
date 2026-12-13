import * as THREE from "three";
import type { Random } from "../core/random";
import { indices } from "../core/range";
import { ball, drum } from "./feast-shapes";
import { pick } from "./pick";
import type { Pile } from "./pile";

export function dressCake(
  rand: Random,
  p: Pile,
  choc: string,
  gold: string,
  gap: number,
  two: number,
) {
  for (const i of indices(0, 46)) {
    const a = rand() * 6.283;
    const k = 0.12 + rand() ** 2 * 0.5;
    const r = 16.8 + rand() * 4;
    const inside = i % 3 === 0;
    p.add(
      new THREE.IcosahedronGeometry(k, 1),
      pick([choc, gold, choc], i % 3),
      inside
        ? [(rand() < 0.5 ? -1 : 1) * (1.55 + rand() * 0.6), k * 0.6, -15 + rand() * 30]
        : [Math.cos(a) * r, k * 0.6, Math.sin(a) * r],
      [rand() * 3, rand() * 3, 0],
    );
  }

  for (const i of indices(0, 66)) {
    const a = (i / 66) * 6.283;
    const x = Math.cos(a) * 16.1;
    const z = Math.sin(a) * 16.1;
    if (Math.abs(x) > gap + 0.4) ball(p, i % 3 ? "#fff6ea" : "#ee6f9c", 0.74, [x, 0.6, z]);
  }
  for (const i of indices(0, 22)) {
    const a = ((i + 0.5) / 22) * 6.283;
    const x = Math.cos(a) * 15.85;
    const z = Math.sin(a) * 15.85;
    if (Math.abs(x) < gap + 2.1) continue;
    p.add(
      new THREE.TorusGeometry(2.1, 0.26, 10, 26, Math.PI),
      "#fff6ea",
      [x, 8.2, z],
      [0, Math.PI / 2 - a, Math.PI],
    );
    const b = (i / 22) * 6.283;
    const X = Math.cos(b) * 15.95;
    const Z = Math.sin(b) * 15.95;
    if (Math.abs(X) > gap + 0.6) {
      ball(p, "#e2202e", 0.46, [X, 8.3, Z]);
      p.add(new THREE.CapsuleGeometry(0.2, 1.1, 5, 10), "#fff6ea", [X, 7.3, Z]);
    }
  }
  for (const i of indices(0, 260)) {
    const a = rand() * 6.283;
    const x = Math.cos(a) * 15.8;
    const z = Math.sin(a) * 15.8;
    if (Math.abs(x) > gap + 0.3)
      p.add(
        new THREE.CapsuleGeometry(0.1, 0.34, 3, 7),
        pick(["#e8413c", "#f7b32b", "#3f8fe6", "#3fae6b", "#8e5bd0", "#fff6ea"], i % 6),
        [x, 1.5 + rand() * 9, z],
        [rand() * 3, Math.PI / 2 - a, rand() * 3],
      );
  }

  for (const side of [-1, 1])
    for (const i of indices(0, 3))
      drum(p, pick(["#3f8fe6", "#f7b32b", "#3fae6b"], i), 0.34, 3.6, [
        side * (3.4 + i * 0.6),
        two + 1.8,
        -3.5 + i * 3.4,
      ]);
}

import * as THREE from "three";
import { indices } from "../core/range";
import type { Guest } from "./feast-folk-seats";
import { along, ball } from "./feast-shapes";
import type { V } from "./feast-size";
import { type Pile, pile } from "./pile";

const UP = 15;
const INK = "#2a1d26";

export function wear(p: Pile, { hat, hatInk, hair, trim }: Guest): void {
  if (hat === "tall") {
    p.tube(hatInk, 14.6, 1.6, [0, UP + 9.6, -1], [-0.1, 0, -0.08], 14.6, 34);
    p.tube(hatInk, 9.4, 17, [0.8, UP + 18.4, -2], [-0.1, 0, -0.08], 10.4, 30);
    p.tube(trim, 9.9, 3.4, [0.2, UP + 12.4, -1.4], [-0.1, 0, -0.08], 10, 30);
  }
  if (hat === "beanie") {
    p.add(
      new THREE.SphereGeometry(12.9, 28, 12, 0, Math.PI * 2, 0, 1.36),
      hatInk,
      [0, UP + 1.6, 0],
      [-0.1, 0, 0],
    );
    p.add(new THREE.TorusGeometry(12.1, 1.9, 8, 30), trim, [0, UP + 4.6, 0], [1.47, 0, 0]);
    ball(p, trim, 3.6, [0, UP + 16.4, -1]);
  }
  if (hat === "bun") {
    ball(p, hair, 6, [0, UP + 14.5, -4]);
    p.add(new THREE.TorusGeometry(4.2, 1.1, 8, 24), hatInk, [0, UP + 11.4, -3], [1.35, 0, 0]);
  }
  if (hat !== "crown") return;
  p.tube(hatInk, 10.6, 5, [0, UP + 10, 0], undefined, 11.2, 30);
  for (const i of indices(0, 9)) {
    const a = (i / 9) * Math.PI * 2;
    const at: V = [Math.sin(a) * 10.5, UP + 14.6, Math.cos(a) * 10.5];
    p.add(new THREE.ConeGeometry(3.3, 5.6, 4), hatInk, at, [0, a, 0], [1, 1, 0.4]);
  }
}

function look(p: Pile, { role, hair, glasses }: Guest): void {
  for (const d of [-1, 1]) {
    if (role === "eat" || role === "spill")
      ball(p, INK, 1.25, [d * 4.4, UP + 1.6, 10.9], [1, 1.35, 0.5]);
    else
      p.add(
        along(
          [
            [-2.1, -0.7, -0.2],
            [-0.9, 0.9, 0.2],
            [0.9, 0.9, 0.2],
            [2.1, -0.7, -0.2],
          ],
          0.55,
          12,
          7,
        ),
        INK,
        [d * 4.5, UP + 1.6, 10.9],
        [0, d * 0.36, 0],
      );
    p.add(
      along(
        [
          [-2.4, 0, 0],
          [0, 0.9, 0.4],
          [2.4, 0, 0],
        ],
        0.7,
        8,
        7,
      ),
      hair,
      [d * 4.8, UP + 6, 10.2],
      [0, d * 0.4, -d * 0.12],
    );
    ball(p, "#ee8a86", 2.5, [d * 6.7, UP - 2.6, 8.9], [1, 0.8, 0.35], [0, d * 0.65, 0]);
    if (glasses)
      p.add(
        new THREE.TorusGeometry(3.5, 0.42, 8, 26),
        INK,
        [d * 4.4, UP + 1.4, 12],
        [0, d * 0.2, 0],
      );
  }
  if (glasses) p.tube(INK, 0.4, 2, [0, UP + 2, 12.5], [0, 0, Math.PI / 2]);
}

export function carveHead(guest: Guest): Pile {
  const p = pile();
  const { skin, hair, long } = guest;
  p.tube(skin, 5, 9, [0, 2.5, 0], undefined, 4.6, 20);
  ball(p, skin, 11.5, [0, UP, 0], [1, 1.08, 0.98]);
  ball(p, skin, 2.1, [0, UP - 1.2, 11.9]);
  for (const d of [-1, 1]) ball(p, skin, 2.7, [d * 11.4, UP - 0.4, 0], [0.5, 1, 0.8]);
  p.add(
    new THREE.SphereGeometry(12.2, 30, 14, 0, Math.PI * 2, 0, 1.5),
    hair,
    [0, UP + 0.5, -0.4],
    [-0.5, 0, 0],
  );
  if (long)
    for (const d of [-1, 1])
      ball(p, hair, 7, [d * 8.2, UP - 7, -4.6], [0.75, 1.75, 0.8], [0.1, 0, d * 0.12]);
  p.add(
    along(
      [
        [-4.2, 0.6, -1.1],
        [-1.8, -1.3, 0],
        [1.8, -1.3, 0],
        [4.2, 0.6, -1.1],
      ],
      0.55,
      14,
      7,
    ),
    "#b3243a",
    [0, UP - 5.2, 10.9],
  );
  look(p, guest);
  wear(p, guest);
  return p;
}

export function carveMouth(): Pile {
  const p = pile();
  ball(p, "#7a1526", 3.3, [0, 0, 0], [1, 0.86, 0.4]);
  ball(p, "#ee7f86", 1.9, [0, -1.3, 0.6], [1, 0.5, 0.4]);
  return p;
}

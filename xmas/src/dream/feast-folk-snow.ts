import * as THREE from "three";
import { indices } from "../core/range";
import { wear } from "./feast-folk-head";
import type { Guest } from "./feast-folk-seats";
import { along, ball } from "./feast-shapes";
import type { V } from "./feast-size";
import { type Pile, pile } from "./pile";

export const ARM = 25;
const UP = 15;
const COAL = "#2b2730";
const CARROT = "#f07a1e";

export function snowBody({ skin, trim }: Guest): Pile {
  const p = pile();
  ball(p, skin, 21, [0, -12, 0], [1, 0.95, 0.82]);
  ball(p, skin, 17.6, [0, 14, 0], [1, 1.02, 0.8]);
  for (const [y, z] of [
    [21, 12.6],
    [13, 14.4],
    [4, 13.2],
  ] as const)
    ball(p, COAL, 1.7, [0, y, z], [1, 1, 0.6]);
  p.add(new THREE.TorusGeometry(8.2, 2.9, 12, 34), trim, [0, 32, 0], [Math.PI / 2, 0, 0]);
  p.add(
    along(
      [
        [5, 31, 8],
        [8, 25, 13.4],
        [8.6, 16, 15.6],
        [10, 8, 15],
      ],
      2.5,
      20,
      10,
    ),
    trim,
    [0, 0, 0],
  );
  for (const i of indices(0, 4))
    p.tube(trim, 0.5, 4, [8.4 + i * 1.1, 4.4, 15], [0, 0, 0.1 * (i - 1.5)]);
  return p;
}

export function snowHead(guest: Guest): Pile {
  const p = pile();
  ball(p, guest.skin, 12.6, [0, UP, 0], [1, 1.02, 0.97]);
  p.add(
    new THREE.ConeGeometry(2.3, 13, 16),
    CARROT,
    [0, UP - 0.6, 17.4],
    [Math.PI / 2 + 0.06, 0, 0],
  );
  for (const d of [-1, 1]) {
    ball(p, COAL, 1.35, [d * 4.4, UP + 2.6, 11.4], [1, 1.15, 0.6]);
    ball(p, "#ffffff", 0.45, [d * 4.4 + 0.45, UP + 3.2, 12.1]);
    ball(p, "#f4a6a0", 2.5, [d * 7.4, UP - 2.4, 9.4], [1, 0.8, 0.35], [0, d * 0.65, 0]);
  }
  for (const i of indices(0, 7)) {
    const a = (i - 3) * 0.215;
    const y = UP - 8.9 + 16 * (1 - Math.cos(a * 1.3));
    ball(p, COAL, 0.85, [Math.sin(a) * 10.6, y, Math.cos(a) * (i % 6 ? 9.6 : 10.6) + 0.2]);
  }
  wear(p, guest);
  return p;
}

const BARK = "#6b4226";

export function snowUpper(): Pile {
  const p = pile();
  ball(p, BARK, 2.5, [0, 0, 0]);
  p.tube(BARK, 1.9, ARM, [0, -ARM / 2, 0], undefined, 2.4, 12);
  p.tube(BARK, 0.8, 7, [2.6, -15, 0], [0, 0, 0.8], 1.1, 8);
  ball(p, BARK, 2, [0, -ARM, 0]);
  return p;
}

export function snowFore({ knit, trim }: Guest, hand: -1 | 1): Pile {
  const p = pile();
  p.tube(BARK, 1.5, 18, [0, -9, 0], undefined, 1.9, 12);
  p.tube(trim, 4.5, 4.6, [0, -18.4, 0], undefined, 4.3, 22);
  ball(p, knit, 5.6, [0, -24.2, 0.2], [0.98, 1.06, 0.6]);
  const curl: V[] = [
    [0, -27, 0.4],
    [0, -30.4, 2.4],
    [0, -30.6, 6.2],
  ];
  for (const x of [-2, 2]) {
    p.add(along(curl, 2.9, 16, 14), knit, [x, 0, 0]);
    ball(p, knit, 2.9, [x, -30.6, 6.2]);
  }
  const thumb: V[] = [
    [hand * 3.6, -21.6, 0.6],
    [hand * 5.8, -23.4, 3.4],
    [hand * 4.8, -25.4, 6.4],
  ];
  p.add(along(thumb, 2, 10, 12), knit, [0, 0, 0]);
  ball(p, knit, 2, [hand * 4.8, -25.4, 6.4]);
  return p;
}

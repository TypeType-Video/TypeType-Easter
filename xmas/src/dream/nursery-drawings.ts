import type * as THREE from "three";
import type { Random } from "../core/random";
import { indices } from "../core/range";
import type { Cell } from "./brush";
import { cutouts, shades } from "./cutouts";
import { type Decal, decals } from "./decals";
import { FIR, NX } from "./nursery-size";
import { pick } from "./pick";
import { PAPER, type Solid } from "./solids";
import { SHIFT } from "./valley-size";
import { V } from "./vec";

export function pinDrawings(rand: Random) {
  const list: Decal[] = [];
  for (const [x, y, z, t] of [
    [-1, 2.6, -8.2, 1.25],
    [1, 3.7, -10, 1],
    [-1, 3.9, -18.6, 1.3],
    [1, 3.8, -17, 1.1],
    [-1, 3.1, -3.4, 0.9],
  ] as const)
    list.push({
      cell: "sun",
      at: V(x * (NX - 0.03), y, z),
      normal: V(-x, 0, 0),
      size: t,
      lit: 0.4,
    });
  const pinned: Cell[] = [
    "house",
    "cat",
    "family",
    "fir",
    "snowman",
    "boat",
    "gift",
    "rainbow",
    "butterfly",
    "heart",
    "star",
    "fish",
  ];
  for (const i of indices(0, 24)) {
    const row = i % 2;
    const z = -2.3 - Math.floor(i / 2) * 0.82 - (i >= 10 ? 5.6 : 0) - (i >= 18 ? 1.4 : 0);
    list.push({
      cell: pick(pinned, (i * 5) % 12),
      at: V(-NX + 0.03, (i >= 10 ? 1.75 : 1.8) + row * 0.82, z - 0.1),
      normal: V(1, 0, 0),
      size: 0.7,
      turn: (rand() - 0.5) * 0.12,
      paper: true,
    });
  }
  for (const z of [-10, -17, -24])
    for (const row of [0, 1])
      list.push({
        cell: pick(pinned, (Math.abs(z) + row * 5) % 12),
        at: V(NX - 0.03, 1.8 + row * 0.82, z),
        normal: V(-1, 0, 0),
        size: 0.72,
        turn: (rand() - 0.5) * 0.12,
        paper: true,
      });
  const art = decals(list, { glow: 0.6, world: true });
  return art;
}
export function gatherGuests(whole: THREE.Group): Solid[] {
  const guests: { at: THREE.Vector3; cell: number; size: number }[] = [];
  for (const i of indices(0, 11)) {
    const a = (i / 11) * 6.283 + 0.3;
    if (Math.cos(a) > 0.86) continue;
    guests.push({
      at: V(Math.sin(a) * 4.1, 0, -11.5 - SHIFT + Math.cos(a) * 4.1),
      cell: 11 + (i % 3),
      size: 1.5 + (i % 4) * 0.1,
    });
  }
  for (const i of indices(0, 9)) {
    const a = 0.5 + (i / 9) * 5.2;
    guests.push({
      at: V(FIR[0] + Math.sin(a) * 2.9, 0, FIR[1] - SHIFT + Math.cos(a) * 2.9),
      cell: 11 + ((i + 1) % 3),
      size: 1.45 + (i % 3) * 0.12,
    });
  }
  whole.add(cutouts(guests), shades(guests));
  return guests.map(({ at }) => ({ disc: [at.x, at.z, PAPER] }));
}

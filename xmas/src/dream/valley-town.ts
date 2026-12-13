import type { Random } from "../core/random";
import { indices } from "../core/range";
import { ramp } from "./glsl";
import { pile } from "./pile";
import { candy, house, parcel, snowman, tree } from "./props";
import type { Solid } from "./solids";
import { pathAt } from "./valley-size";

export function buildTown(solids: Solid[], rand: Random) {
  const town = pile();
  const R = ["#ef4b45", "#ffc531", "#3f8fe6", "#4fb860", "#ff8a3c", "#b06be0", "#ff7fb2"];
  const ink = (i: number): string => R[((i % 7) + 7) % 7] ?? "#ef4b45";
  const GREEN = [
    ["#2f9a48", "#43b659", "#6fcf6a"],
    ["#1f8a6a", "#35a884", "#5cc7a0"],
    ["#3a9e3a", "#62b840", "#9ad04a"],
  ];
  const face = (x: number, z: number): number => Math.atan2(pathAt(z) - x, 2.5);
  const spot = (z: number, off: number): { x: number; z: number; ry: number } => {
    const x = pathAt(z) + off;
    return { x, z, ry: face(x, z) };
  };
  const homes: [number, number, number][] = [
    [-31, -7.4, 0.9],
    [-39, 7.6, 1],
    [-48, -8, 1.12],
    [-57, 7.4, 1.05],
    [-66, -7.6, 1.2],
    [-74, 8.4, 1.15],
    [-84, -9.6, 1.2],
    [-86, 10.4, 1.1],
  ];
  homes.forEach(([z, off, s], i) => {
    const a = spot(z, off);
    house(
      town,
      { ...a, s },
      ["#ffd95a", "#ffb7cf", "#a8dcf7", "#ffc48a"][i % 4] ?? "#ffd95a",
      ["#ef4b45", "#3f8fe6", "#b06be0", "#4fb860"][i % 4] ?? "#ef4b45",
      ink(i + 2),
    );
    solids.push({ disc: [a.x, a.z, 2.1 * s] });
  });
  for (const i of indices(0, 46)) {
    const z = -10 - i * 1.78 - rand() * 1.2;
    const side = i % 2 ? 1 : -1;
    const off = side * (3.4 + rand() * 9.5);
    const h = 1.3 + rand() * 2.6 + ramp(20, 80, -z) * 1.4;
    const x = Math.max(0.32 * h - 14.2, Math.min(14.2 - 0.32 * h, pathAt(z) + off));
    if (homes.some(([hz, ho, hs]) => Math.hypot(pathAt(hz) + ho - x, hz - z) < 3.1 * hs)) continue;
    tree(town, { x, z, ry: rand() * 6 }, h, GREEN[i % 3] ?? ["#36a64a"]);
    solids.push({ disc: [x, z, 0.29 * h] });
  }
  for (const [z, off, k] of [
    [-22, 3.2, 0],
    [-44, 3.6, 1],
    [-61, -3.5, 2],
    [-79, 3.8, 3],
  ] as const) {
    const a = spot(z, off);
    snowman(town, a, ink(k * 3 + 5), ink(k * 2));
    solids.push({ disc: [a.x, a.z, 0.55] });
  }
  for (const i of indices(0, 12)) {
    const z = -27 - i * 5.4;
    const a = spot(z, (i % 2 ? 1 : -1) * 2.35);
    candy(town, a, 1.5 + rand() * 0.7, ink(i * 2));
    solids.push({ disc: [a.x, a.z, 0.08] });
  }
  for (const i of indices(0, 9)) {
    const z = -50 - i * 4.6;
    const a = spot(z, (i % 2 ? -1 : 1) * (2.9 + rand() * 1.4));
    const s = 0.45 + rand() * 0.5;
    parcel(town, a, s, ink(i), ink(i + 3));
    solids.push({ disc: [a.x, a.z, s * 0.6] });
  }
  return town;
}

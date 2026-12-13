import type { Random } from "../core/random";
import { indices } from "../core/range";
import { CELLS } from "./brush";
import { SEA } from "./more";
import { clear, POOL } from "./pool-size";
import type { Swimmer } from "./swim";

export function stockSea(rand: Random) {
  const sea: Swimmer[] = [];
  const D = (d: number): number => POOL.z0 - d;
  const more = (n: (typeof SEA)[number]): number => SEA.indexOf(n);
  const put = (
    n: (typeof SEA)[number],
    x: number,
    y: number,
    d: number,
    size: number,
    o: Partial<Swimmer> = {},
  ): void =>
    void (
      (o.rx || clear(x, d, 4.8)) &&
      sea.push({ more: true, cell: more(n), at: [x, POOL.y + y, D(d)], size, ...o })
    );
  const fish = (x: number, y: number, d: number, size: number, o: Partial<Swimmer>): void =>
    void sea.push({
      more: false,
      cell: CELLS.indexOf("fish"),
      at: [x, POOL.y + y, D(d)],
      size,
      ...o,
    });
  put("whale", 0, 9.6, 34, 9.5, { rx: 7.5, rz: 17, speed: 0.13 });
  put("whale", 1, 4.4, 47, 4.2, { rx: 7, rz: 12, speed: -0.17 });
  for (const i of indices(0, 62)) {
    const d = 12 + rand() * 88;
    const deep = 1.2 + rand() * 9;
    fish((rand() - 0.5) * 7, deep, d, 1 + rand() * 1.5, {
      rx: 4 + rand() * 6,
      rz: 1 + rand() * 3,
      speed: (0.22 + rand() * 0.3) * (i % 3 ? 1 : -1),
    });
  }
  for (const k of indices(0, 3))
    for (const i of indices(0, 13))
      fish((i % 4) * 0.7 - 1, 3 + k * 2.2 + (i % 3) * 0.55, 24 + k * 17 + i * 0.45, 0.85, {
        rx: 8,
        rz: 5,
        speed: 0.36 + k * 0.05,
      });
  for (const [x, y, d, z] of [
    [-3.6, 3.4, 23, 2.6],
    [4, 5.6, 41, 2.2],
    [-2, 7, 60, 2.8],
    [2, 3, 88, 2.8],
    [-3, 4, 97, 2.4],
  ] as const)
    put("turtle", x, y, d, z, { rx: 5, rz: 6, speed: 0.19 });
  for (const i of indices(0, 26))
    put(
      "jelly",
      (i % 2 ? 1 : -1) * (1.6 + rand() * 4.6),
      3.2 + rand() * 7.5,
      52 + i * 1.7,
      1.5 + rand() * 1.7,
      { rx: 0.5, rz: 0.4, speed: 0.4, sway: 0.7 },
    );
  for (const i of indices(0, 15))
    put(
      "seahorse",
      (i % 2 ? 1 : -1) * (2.2 + rand() * 3.6),
      1.8 + rand() * 3,
      18 + i * 6,
      1.3 + rand() * 0.5,
      { rx: 0.35, rz: 0.3, speed: 0.6 },
    );
  put("octopus", -4.2, 2.5, 57, 5.2, { sway: 0.5 });
  put("ship", 4.6, 3.2, 50, 8);
  put("octopus", 4.6, 2, 72, 4.2, { sway: 0.5 });
  put("octopus", -3.8, 1.8, 92, 3.8, { sway: 0.5 });
  put("whale", 0, 5, 84, 6.5, { rx: 6, rz: 9, speed: 0.15 });
  for (const i of indices(0, 92)) {
    const e = i % 2 ? 1 : -1;
    const d = 8 + i * 1.02;
    const s = 1.7 + rand() * 2.6;
    put(i % 5 === 3 ? "coral" : "weed", e * (2.7 + rand() ** 1.4 * 9), s * 0.43, d, s, {
      sway: i % 5 === 3 ? 0.15 : 1,
    });
  }
  for (const i of indices(0, 28)) {
    const e = i % 2 ? 1 : -1;
    const s = 0.8 + rand() * 0.8;
    put(
      (["crab", "starfish", "shell"] as const)[i % 3] ?? "crab",
      e * (1.5 + rand() * 4),
      s * 0.36,
      12 + i * 3.4,
      s,
      i % 3 ? {} : { rx: 1.2, rz: 0.01, speed: 0.5 },
    );
  }
  for (const _ of indices(0, 40))
    put("bubble", (rand() - 0.5) * 18, 2 + rand() * 11, 8 + rand() * 72, 0.25 + rand() * 0.5, {
      rx: 0.2,
      rz: 0.2,
      speed: 0.8,
    });
  return { sea, D };
}

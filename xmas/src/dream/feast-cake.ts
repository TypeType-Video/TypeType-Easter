import * as THREE from "three";
import { seeded } from "../core/random";
import { indices } from "../core/range";
import { cakeTools } from "./feast-dough";
import { dressCake } from "./feast-icing";
import { along, ball } from "./feast-shapes";
import { CAKE, type P } from "./feast-size";
import { pick } from "./pick";

export function cake(p: P): void {
  const rand = seeded(5);
  const { gap } = CAKE;
  p.place(0, 0, CAKE.z);
  const tier = cakeTools(gap, rand, p);
  const choc = "#8a4726";
  const gold = "#d9964a";
  const cream = "#fff1d8";
  const jam = "#e0323c";
  const one = tier(
    15,
    0,
    [
      [choc, 3.1, 0.34],
      [cream, 0.85, 0.75],
      [jam, 0.6, 1.0],
      [gold, 3.1, 0.34],
      [cream, 0.85, 0.75],
      [jam, 0.6, 1.0],
      [choc, 3.1, 0.34],
    ],
    "#ffdfe6",
    "#ee6f9c",
  );
  const two = tier(
    9,
    one,
    [
      [gold, 2.5, 0.3],
      [cream, 0.75, 0.7],
      ["#7b4bb5", 0.5, 0.9],
      [choc, 2.5, 0.3],
    ],
    "#fff6e6",
    "#8a4726",
  );
  const swirl = (x: number, y: number, z: number, s: number): void => {
    for (const i of indices(0, 4))
      p.add(
        new THREE.TorusGeometry((1.05 - i * 0.28) * s, 0.42 * s, 10, 22),
        "#fff6ea",
        [x, y + 0.35 * s + i * 0.5 * s, z],
        [Math.PI / 2, 0, 0],
      );
    ball(p, "#e2202e", 0.82 * s, [x, y + 2.75 * s, z]);
    p.add(
      along(
        [
          [x, y + 3.5 * s, z],
          [x + 0.15, y + 4.3 * s, z],
          [x + 0.6 * s, y + 5.0 * s, z],
        ],
        0.07 * s,
        8,
        6,
      ),
      "#3c7a34",
      [0, 0, 0],
    );
  };
  for (const i of indices(0, 14)) {
    const a = 0.36 + (i / 14) * 6.283;
    const x = Math.cos(a) * 12.6;
    const z = Math.sin(a) * 12.6;
    if (Math.abs(x) > gap + 1.2) swirl(x, one, z, 1);
  }
  for (const i of indices(0, 8)) {
    const a = 0.39 + i * 0.785;
    swirl(Math.cos(a) * 7.2, two, Math.sin(a) * 7.2, 0.8);
  }

  for (const i of indices(0, 22)) {
    const side = i % 2 ? 1 : -1;
    const z = -13 + rand() * 26;
    const y = pick([3.6, 8.1], i % 4 > 1 ? 1 : 0);
    const s = 0.75 + rand() * 0.45;
    ball(p, "#ea2f37", s, [side * (gap + 0.12), y, z], [0.42, 1, 1.15]);
    ball(p, "#ffd2c8", s * 0.55, [side * (gap - 0.1), y, z], [0.5, 1, 1.15]);
  }
  dressCake(rand, p, choc, gold, gap, two);
}

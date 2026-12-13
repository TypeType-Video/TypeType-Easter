import { indices } from "../core/range";
import { NX, PRIMARY } from "./nursery-size";
import { pick } from "./pick";
import type { Pile } from "./pile";
import type { Solid } from "./solids";

export function setTables(
  toy: Pile,
  CRAYONS: string[],
  solids: Solid[],
  chair: (x: number, z: number, ry: number, ink: string) => void,
) {
  const table = (x: number, z: number, ink: string, k: number): void => {
    toy.place(x, 0, z);
    toy
      .tube(ink, 0.62, 0.035, [0, 0.54, 0], undefined, 0.62, 40)
      .tube("#fff8ea", 0.6, 0.006, [0, 0.561, 0], undefined, 0.6, 40);
    for (const i of indices(0, 4)) {
      const a = 0.78 + i * 1.571;
      toy.tube(
        "#e8d2a8",
        0.027,
        0.53,
        [Math.cos(a) * 0.42, 0.265, Math.sin(a) * 0.42],
        [Math.sin(a) * 0.06, 0, -Math.cos(a) * 0.06],
      );
    }
    toy.tube("#ffffff", 0.045, 0.1, [0.05, 0.614, 0.02], undefined, 0.05);
    for (const i of indices(0, 6)) {
      const a = i * 1.05;
      toy.tube(
        pick(CRAYONS, i),
        0.0085,
        0.15,
        [0.05 + Math.cos(a) * 0.026, 0.66, 0.02 + Math.sin(a) * 0.026],
        [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25],
      );
    }
    for (const i of indices(0, 4)) {
      const a = k + i * 1.7;
      toy.tube(
        pick(CRAYONS, (i + k) % 6),
        0.009,
        0.1,
        [Math.cos(a) * 0.33, 0.574, Math.sin(a) * 0.33],
        [Math.PI / 2, 0, a * 2.1],
      );
    }
    solids.push({ disc: [x, z, 0.6] });
    for (const i of indices(0, 4)) {
      const a = k * 0.6 + i * 1.571;
      const r = 0.82 + (i % 2) * 0.1;
      chair(x + Math.sin(a) * r, z + Math.cos(a) * r, a, pick(PRIMARY, (i + k) % 7));
    }
  };
  table(-4.9, -5.2, "#ffc531", 0);
  table(4.6, -6.2, "#ef4b45", 1);
  table(-5.6, -11.8, "#3f8fe6", 2);
  table(5.3, -13.2, "#4fb860", 3);
  table(6, -19.6, "#ff8a3c", 4);
}
export function fillShelves(toy: Pile, solids: Solid[]) {
  const shelf = (z: number): void => {
    toy.place(-NX + 0.22, 0, z);
    toy
      .box("#f3e3c2", [0.4, 0.04, 2.6], [0, 1.1, 0])
      .box("#f3e3c2", [0.4, 0.04, 2.6], [0, 0.56, 0])
      .box("#f3e3c2", [0.4, 0.05, 2.6], [0, 0.03, 0])
      .box("#fff5dd", [0.02, 1.1, 2.6], [-0.19, 0.56, 0]);
    for (const i of indices(0, 4 + 1))
      toy.box("#f3e3c2", [0.4, 1.1, 0.035], [0, 0.56, -1.29 + i * 0.645]);
    for (const i of indices(0, 4)) {
      toy.box(
        pick(PRIMARY, (i + 1) % 7),
        [0.33, 0.3, 0.5],
        [0.01, 0.2, -0.97 + i * 0.645],
        undefined,
        0.05,
      );
      if (i % 2)
        for (const k of indices(0, 8))
          toy.box(
            pick(PRIMARY, (k * 3 + i) % 7),
            [0.24, 0.27 + (k % 3) * 0.05, 0.045],
            [0, 0.73 + (k % 3) * 0.02, -1.17 + i * 0.645 + k * 0.058],
            undefined,
            0.004,
          );
      else {
        toy.ball(pick(PRIMARY, i % 7), 0.15, [0, 0.73, -1.05 + i * 0.645]);
        toy.ball(pick(PRIMARY, (i + 3) % 7), 0.1, [0.03, 0.68, -0.8 + i * 0.645]);
      }
    }
    for (const i of indices(0, 5))
      toy.box(pick(PRIMARY, i), [0.16, 0.16, 0.16], [0, 1.2, -1 + i * 0.19], [0, i, 0], 0.015);
    toy.box(pick(PRIMARY, 5), [0.16, 0.16, 0.16], [0, 1.36, -0.9], [0, 0.4, 0], 0.015);
    solids.push({ box: [-NX, z - 1.32, -NX + 0.44, z + 1.32] });
  };
  shelf(-9);
  shelf(-16.5);
}

import * as THREE from "three";
import type { Random } from "../core/random";
import { indices } from "../core/range";
import { FIR, NX, PRIMARY } from "./nursery-size";
import { pick } from "./pick";
import { type Pile, pile } from "./pile";
import type { Solid } from "./solids";
import { waxMaterial } from "./world";

export function stackPresents(toy: Pile) {
  for (const [x, z, s, c, r] of [
    [-1.35, 0.7, 0.42, 0, 4],
    [-0.75, 1.25, 0.3, 2, 1],
    [0.2, 1.3, 0.48, 3, 5],
    [1.1, 0.95, 0.34, 5, 1],
    [1.35, 0.2, 0.28, 6, 2],
    [0.65, 1.55, 0.22, 1, 0],
  ] as const) {
    toy.place(FIR[0] + x, 0, FIR[1] + z, x);
    toy
      .box(pick(PRIMARY, c), [s, s * 0.8, s], [0, s * 0.4, 0], undefined, 0.01)
      .box(pick(PRIMARY, r), [s * 1.012, s * 0.81, s * 0.16], [0, s * 0.4, 0], undefined, 0.004)
      .box(pick(PRIMARY, r), [s * 0.16, s * 0.812, s * 1.012], [0, s * 0.4, 0], undefined, 0.004);
    for (const d of [-1, 1])
      toy.add(
        new THREE.TorusGeometry(s * 0.13, s * 0.04, 8, 18),
        pick(PRIMARY, r),
        [d * s * 0.13, s * 0.88, 0],
        [0, 0.3 * d, d * 0.5],
      );
  }
}
export function layTrack(toy: Pile, solids: Solid[]) {
  for (const i of indices(0, 40)) {
    const a = (i / 40) * 6.283;
    toy.box(
      "#c79b62",
      [0.05, 0.015, 0.2],
      [FIR[0] + Math.cos(a) * 2.15, 0.01, FIR[1] + Math.sin(a) * 2.15],
      [0, -a + 1.571, 0],
      0.004,
    );
  }
  for (const r of [2.09, 2.21])
    toy.add(
      new THREE.TorusGeometry(r, 0.009, 6, 120),
      "#b9bec6",
      [FIR[0], 0.028, FIR[1]],
      [Math.PI / 2, 0, 0],
    );
  toy.place(0, 0, 0).box("#e8c48c", [0.06, 1.75, 4.1], [-NX + 0.03, 2.45, -12.75], undefined, 0.02);

  for (const i of indices(0, 9)) {
    const a = i * 0.698 + 0.2;
    const r = 3.05 + (i % 2) * 0.22;
    toy.place(Math.sin(a) * r, 0, -11.5 + Math.cos(a) * r, a);
    toy
      .ball(pick(PRIMARY, i % 7), 0.3, [0, 0.1, 0], [1, 0.36, 1])
      .ball("#fff7e6", 0.025, [0, 0.205, 0]);
    solids.push({ disc: [Math.sin(a) * r, -11.5 + Math.cos(a) * r, 0.12] });
  }
}
export function layTrain(group: THREE.Group, solids: Solid[]) {
  const train = new THREE.Group();
  const wagon = (ink: string, engine: boolean): THREE.Object3D => {
    const t = pile();
    t.box("#4b4f58", [0.15, 0.03, 0.36], [0, 0.09, 0], undefined, 0.01);
    if (engine)
      t.tube(ink, 0.065, 0.24, [0, 0.175, 0.05], [Math.PI / 2, 0, 0])
        .box(ink, [0.15, 0.19, 0.13], [0, 0.2, -0.11], undefined, 0.015)
        .box("#ffc531", [0.18, 0.025, 0.17], [0, 0.305, -0.11], undefined, 0.01)
        .tube("#ffc531", 0.02, 0.09, [0, 0.27, 0.11], undefined, 0.032);
    else
      t.box(ink, [0.15, 0.11, 0.33], [0, 0.16, 0], undefined, 0.015)
        .ball("#fff7e6", 0.05, [0, 0.24, 0.07])
        .ball("#4fb860", 0.05, [0.02, 0.24, -0.06]);
    for (const z of [-0.12, 0.12])
      for (const x of [-0.08, 0.08])
        t.tube("#ef4b45", 0.045, 0.02, [x, 0.05, z], [0, 0, Math.PI / 2]);
    return t.drawn({ pen: 0.016, wob: 0.012, line: 0.007 });
  };
  const cars = [
    wagon("#ef4b45", true),
    wagon("#3f8fe6", false),
    wagon("#4fb860", false),
    wagon("#ffc531", false),
  ];
  train.add(...cars);
  group.add(train);
  solids.push({ disc: [FIR[0], FIR[1], 1.45] });
  return cars;
}
export function scatterToys(rand: Random, solids: Solid[], toy: Pile, CRAYONS: string[]) {
  for (const i of indices(0, 46)) {
    const z = -2 - rand() * 21;
    const x = (rand() < 0.5 ? -1 : 1) * (2.1 + rand() * 5.6);
    if (
      solids.some((s) =>
        "disc" in s
          ? Math.hypot(s.disc[0] - x, s.disc[1] - z) < s.disc[2] + 0.25
          : x > s.box[0] - 0.2 && x < s.box[2] + 0.2 && z > s.box[1] - 0.2 && z < s.box[3] + 0.2,
      ) ||
      Math.hypot(x, z + 11.5) < 2.7
    )
      continue;
    toy.place(x, 0, z, rand() * 6);
    const k = i % 4;
    const c = pick(PRIMARY, i % 7);
    if (k === 0) toy.ball(c, 0.11, [0, 0.11, 0]);
    else if (k === 1)
      toy
        .box(c, [0.16, 0.16, 0.16], [0, 0.08, 0], undefined, 0.015)
        .box(
          pick(PRIMARY, (i + 2) % 7),
          [0.16, 0.16, 0.16],
          [0.21, 0.08, 0.04],
          [0, 0.5, 0],
          0.015,
        );
    else if (k === 2)
      for (const n of indices(0, 4))
        toy.tube(
          pick(CRAYONS, (i + n) % 6),
          0.012,
          0.13,
          [n * 0.07, 0.013, (n % 2) * 0.05],
          [Math.PI / 2, 0, n * 0.9],
        );
    else
      for (const n of indices(0, 4))
        toy.add(
          new THREE.TorusGeometry(0.15 - n * 0.026, 0.03, 8, 22),
          pick(PRIMARY, (i + n) % 7),
          [0, 0.03 + n * 0.055, 0],
          [Math.PI / 2, 0, 0],
        );
  }
}
export function fillBallPit(rand: Random, group: THREE.Group) {
  const balls = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.085, 14, 10),
    waxMaterial({ instanced: true, pen: 0.022, wob: 0.01 }),
    520,
  );
  const m = new THREE.Matrix4();
  for (const i of indices(0, 520)) {
    const a = rand() * 6.283;
    const r = Math.sqrt(rand()) * 1.27;
    balls.setMatrixAt(
      i,
      m.makeTranslation(
        4.4 + Math.cos(a) * r,
        0.1 + rand() * 0.27 * (1 - r * 0.2),
        -16.8 + Math.sin(a) * r,
      ),
    );
    balls.setColorAt(i, new THREE.Color(PRIMARY[i % 7]));
  }
  balls.receiveShadow = true;
  group.add(balls);
  return m;
}

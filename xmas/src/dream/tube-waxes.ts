import type * as THREE from "three";
import { indices } from "../core/range";
import { pick } from "./pick";
import { type Pile, pile } from "./pile";
import { type Lump, lie, stand } from "./tube-place";
import { arcAt, lineAt } from "./tube-size";

const WAXES = [
  [91.5, 0.58, 0.5, "#ef4b45"],
  [93.5, 2.75, -0.3, "#ff8fc0"],
  [96.5, -0.5, -0.4, "#3f8fe6"],
  [98, 1.75, 0.6, "#ff8a3c"],
  [100, -1.9, 0.2, "#3fae4b"],
  [101, 0.45, 0.3, "#ffc531"],
  [103.5, 3.1, -0.5, "#3f8fe6"],
  [106, -0.45, -0.5, "#4fb860"],
  [106.5, 1.3, 0.2, "#ef4b45"],
  [110.5, 0.62, 0.35, "#b06be0"],
] as const;
const TABLES = [
  [72, 0.06, "#ef4b45"],
  [77.5, -0.16, "#3f8fe6"],
  [83, 0.11, "#4fb860"],
] as const;
const SEATS = ["#ffc531", "#ff8a3c", "#b06be0"] as const;
const FLOOR = -Math.PI / 2;

function setTable(kids: Pile, lumps: Lump[], s: number, off: number, ink: string): void {
  const th = FLOOR + off;
  kids.base.copy(stand(s, th, s));
  kids.tube(ink, 0.62, 0.04, [0, 0.54, 0], undefined, 0.62, 36);
  for (const i of indices(0, 4)) {
    const a = 0.78 + i * 1.57;
    kids.tube("#e8d2a8", 0.028, 0.53, [Math.cos(a) * 0.42, 0.285, Math.sin(a) * 0.42]);
  }
  lumps.push({ s, th, turn: 0, half: 0, r: 0.6 });
  for (const i of indices(0, 3)) {
    const a = i * 2.1 + 0.4 + s;
    const at = s - Math.cos(a);
    const angle = th + Math.sin(a) / arcAt(s, th);
    const seat = pick(SEATS, i);
    kids.base.copy(stand(at, angle, a));
    kids.box(seat, [0.34, 0.04, 0.33], [0, 0.32, 0]).box(seat, [0.34, 0.13, 0.03], [0, 0.6, 0.158]);
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        const h = v > 0 ? 0.6 : 0.32;
        kids.tube("#e8d2a8", 0.016, h, [u * 0.14, h / 2, v * 0.145]);
      }
    lumps.push({ s: at, th: angle, turn: 0, half: 0, r: 0.2 });
  }
}

function layWax(kids: Pile, wax: Lump, ink: string): void {
  const R = wax.r;
  const L = R * 8.4;
  const flat: [number, number, number] = [Math.PI / 2, 0, 0];
  const nose: [number, number, number] = [-Math.PI / 2, 0, 0];
  kids.base.copy(lie(wax));
  kids
    .tube(ink, R, L, [0, 0, 0], flat, R, 40)
    .tube("#fff6e2", R * 1.012, L * 0.72, [0, 0, 0], flat, R * 1.012, 40);
  for (const d of [-1, 1])
    kids.tube("#3a3640", R * 1.018, R * 0.16, [0, 0, d * L * 0.31], flat, R * 1.018, 40);
  kids
    .tube(ink, R * 0.86, R * 0.4, [0, 0, -L / 2 - R * 0.2], nose, R * 0.8, 36)
    .tube(ink, R * 0.8, R * 1.5, [0, 0, -L / 2 - R * 1.1], nose, R * 0.2, 36);
}

export function standWaxes(group: THREE.Group) {
  const kids = pile();
  const lumps: Lump[] = [];
  for (const [s, off, ink] of TABLES) setTable(kids, lumps, s, off, ink);
  for (const [s, off, turn, ink] of WAXES) {
    const r = s > 105 ? 0.45 : 0.62;
    const wax = { s, th: lineAt(s) + off, turn, half: r * 5, r };
    layWax(kids, wax, ink);
    lumps.push({ ...wax, half: r * 5.4 });
  }
  const solid = kids.drawn({ pen: 0.06, wob: 0.03, line: 0.022 });
  for (const o of solid.children) o.frustumCulled = false;
  group.add(solid);
  return { lumps, solid };
}

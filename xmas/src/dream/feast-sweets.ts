import * as THREE from "three";
import { seeded } from "../core/random";
import { indices } from "../core/range";
import { along, ball, drum, lathe } from "./feast-shapes";
import { type P, type Round, type V, WICKS } from "./feast-size";
import { pick } from "./pick";

export function candles(p: P, rounds: Round[]): void {
  const rand = seeded(8);
  const inks = ["#e0323c", "#fff0cf", "#e0323c", "#f3c34a", "#fff0cf"];
  WICKS.slice(0, 5).forEach(([x, y, z], i) => {
    const h = y - 1.7;
    const r = pick([2.1, 2.5, 2.2, 2.6, 2.3], i);
    const ink = pick(inks, i);
    p.place(x, 0, z, i);
    p.add(
      lathe([
        [0, 0.1],
        [4.6, 0.1],
        [5.3, 0.9],
        [4.9, 0.95],
        [4.2, 0.5],
        [0, 0.5],
      ]),
      "#d8a53c",
      [0, 0, 0],
    );
    p.add(new THREE.TorusGeometry(0.95, 0.26, 12, 30), "#d8a53c", [5.9, 0.95, 0]);
    drum(p, ink, r, h, [0, 0.5 + h / 2, 0], undefined, r * 0.96);
    ball(p, ink, r * 0.97, [0, h + 0.35, 0], [1, 0.22, 1]);
    for (const _ of indices(0, 9)) {
      const a = rand() * 6.283;
      const l = 1.5 + rand() * h * 0.45;
      p.add(new THREE.CapsuleGeometry(0.36, l, 6, 10), ink, [
        Math.cos(a) * r * 0.98,
        h + 0.4 - l / 2,
        Math.sin(a) * r * 0.98,
      ]);
    }
    p.tube("#2c2028", 0.12, 1.3, [0, h + 1.1, 0]);
    rounds.push({ x, z, r: 5.2, h });
  });
}
export function canes(p: P, rounds: Round[]): void {
  for (const [z, w, H, a, b] of [
    [0, 6.2, 11, "#e02b36", "#fff6ea"],
    [-15, 6.6, 12.5, "#2f9f4a", "#fff6ea"],
    [-29, 6.2, 11.5, "#e02b36", "#fff6ea"],
  ] as const)
    for (const side of [-1, 1]) {
      p.place(side * w, 0, z + side * 0.5, side > 0 ? Math.PI : 0);
      const R = 2.75;
      const up = H - R;
      const turn = Math.PI * 1.12;
      const len = up + R * turn;
      const n = 22;
      const at = (s: number): V => {
        if (s < up) return [0, s, 0];
        const f = (s - up) / R;
        return [R - Math.cos(f) * R, up + Math.sin(f) * R, 0];
      };
      for (const i of indices(0, n)) {
        const s0 = (i / n) * len;
        const s1 = ((i + 1) / n) * len;
        const pts: V[] = [];
        for (const k of indices(0, 5 + 1)) pts.push(at(s0 + ((s1 - s0) * k) / 5));
        p.add(along(pts, 0.56, 6, 14), i % 2 ? a : b, [0, 0, 0]);
      }
      ball(p, n % 2 ? b : a, 0.55, at(len));
      ball(
        p,
        pick(["#f7b32b", "#8e5bd0", "#f277a6"], Math.abs(z) % 3),
        1.75,
        [0, 0.35, 0],
        [1, 0.8, 1],
      );
      rounds.push({ x: side * w, z: z + side * 0.5, r: 1.75, h: 1.6 });
    }
}
export function cookies(p: P): void {
  p.place(-16.5, 0, -24);
  p.add(
    lathe(
      [
        [0, 0.25],
        [6.5, 0.25],
        [7, 0.4],
        [10.6, 1.5],
        [11, 1.85],
        [10.8, 2],
        [7, 0.9],
        [0, 0.7],
      ],
      72,
    ),
    "#fffaf0",
    [0, 0, 0],
  );
  p.add(
    new THREE.TorusGeometry(10.1, 0.16, 8, 72),
    "#2f63c8",
    [0, 1.78, 0],
    [Math.PI / 2, 0, 0],
  ).add(new THREE.TorusGeometry(8.6, 0.12, 8, 72), "#2f63c8", [0, 1.36, 0], [Math.PI / 2, 0, 0]);
  const cut = (pts: [number, number][], ink: string, at: V, turn: V, d = 1.1): void => {
    const s = new THREE.Shape();
    pts.forEach(([x, y], i) => {
      if (i) s.lineTo(x, y);
      else s.moveTo(x, y);
    });
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: d,
      bevelEnabled: true,
      bevelSize: 0.22,
      bevelThickness: 0.22,
      bevelSegments: 2,
    });
    p.add(g, "#c98544", at, turn);
    const top = new THREE.Shape();
    pts.forEach(([x, y], i) => {
      if (i) top.lineTo(x * 0.84, y * 0.84);
      else top.moveTo(x * 0.84, y * 0.84);
    });
    top.closePath();
    p.add(new THREE.ExtrudeGeometry(top, { depth: d + 0.55, bevelEnabled: false }), ink, at, turn);
  };
  const star = (n: number, R: number, r: number): [number, number][] =>
    Array.from({ length: n * 2 }, (_, i) => {
      const a = (i / (n * 2)) * 6.283 + Math.PI / 2;
      const k = i % 2 ? r : R;
      return [Math.cos(a) * k, Math.sin(a) * k];
    });
  const heart: [number, number][] = Array.from({ length: 40 }, (_, i) => {
    const t = (i / 40) * 6.283;
    return [
      0.22 * 16 * Math.sin(t) ** 3,
      0.22 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
    ];
  });
  const fir: [number, number][] = [
    [0, 5],
    [2.2, 2.3],
    [1.3, 2.3],
    [3.2, -0.6],
    [1.9, -0.6],
    [4, -3.6],
    [0.8, -3.6],
    [0.8, -5],
    [-0.8, -5],
    [-0.8, -3.6],
    [-4, -3.6],
    [-1.9, -0.6],
    [-3.2, -0.6],
    [-1.3, 2.3],
    [-2.2, 2.3],
  ];
  cut(star(5, 4.8, 2.3), "#fff6ea", [-2.5, 0.95, 2.5], [-Math.PI / 2, 0, 0.3]);
  cut(heart, "#e8413c", [3.2, 1, 3.4], [-Math.PI / 2, 0, -0.5]);
  cut(fir, "#3fae6b", [-1.5, 6.4, -2.5], [-0.42, 0.35, 0.1]);
  cut(star(6, 4.4, 2.6), "#8fc7ff", [4.6, 2.6, -3.4], [-1.15, 0, -0.4]);
}

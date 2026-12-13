import { indices } from "../core/range";
import { C } from "./paint";
import { STEP } from "./score";
import { cue, lock, type World } from "./world";

const GAPS = [0.5, 0.2, 0.55, 0.85, 0.45, 0.1, 0.6] as const;
const LANES = [
  [0, 4],
  [2, 3],
  [1, 4],
  [0, 2],
  [3, 4],
  [0, 1],
  [2, 4],
  [1, 3],
] as const;
const WAYS = [0, Math.PI, -0.8, -2.3, 0.25, -1.57, 2.9, -0.5, -2.7] as const;
const FALL = 78;
const SIDE = 150;
const THROW = 300;
const AIM = 5 * STEP;

export function blade(w: World, x: number, y: number, angle: number, long = 9, hot = true): void {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const { p } = w;
  const to = (a: number, b: number): readonly [number, number] => [
    x + c * a - s * b,
    y + s * a + c * b,
  ];
  const draw = (a: number, b: number, wide: number, ink: string, side = 0): void => {
    const [x0, y0] = to(a, side);
    const [x1, y1] = to(b, side);
    p.line(x0, y0, x1, y1, ink, wide);
  };
  draw(-long, long - 1, 5, C.k);
  draw(-long, -1, 3, hot ? C.rim : C.dim);
  draw(-long + 2, -3, 1, C.k);
  draw(1, long - 4, 3, hot ? C.w : C.dim);
  draw(long - 5, long, 1, hot ? C.w : C.dim, 1);
  if (hot) w.threats.push({ kind: "blade", x, y, angle, long });
}

export function rain(w: World, from: number, rows: number, gap = 34): void {
  const { box, t } = w;
  for (const n of indices(0, rows)) {
    const start = from + n * 4 * STEP;
    const y = box.y - 10 + (t - start) * FALL;
    cue(w, "scalpel", start, 0.4, n % 2 ? 0.5 : -0.5);
    if (t < start || y > box.y + box.h + 12) continue;
    const hole = box.x + gap / 2 + (GAPS[n % GAPS.length] ?? 0.5) * (box.w - gap);
    for (const k of indices(0, Math.ceil(box.w / 12))) {
      const x = box.x + 6 + k * 12;
      if (Math.abs(x - hole) > gap / 2) blade(w, x, y, Math.PI / 2);
    }
  }
}

export function lanes(w: World, from: number, count: number): void {
  const { box, t } = w;
  for (const n of indices(0, count)) {
    const start = from + n * 3 * STEP;
    const side = n % 2 ? 1 : -1;
    const x = side < 0 ? box.x - 60 + (t - start) * SIDE : box.x + box.w + 60 - (t - start) * SIDE;
    cue(w, "scalpel", start + 60 / SIDE - 0.05, 0.4, side * 0.6);
    if (t < start || x < box.x - 62 || x > box.x + box.w + 62) continue;
    for (const lane of LANES[n % LANES.length] ?? []) {
      const y = box.y + 8 + lane * ((box.h - 16) / 4);
      w.over.push(() => blade(w, x, y, side < 0 ? 0 : Math.PI));
      w.threats.push({ kind: "blade", x, y, angle: 0, long: 9 });
    }
  }
}

export function ring(w: World, from: number, count: number): void {
  for (const n of indices(0, count)) {
    const start = from + n * 3 * STEP;
    const age = w.t - start;
    if (age < 0 || age > AIM + 0.7) continue;
    const spot = lock(w, `ring${start.toFixed(2)}`);
    const way = WAYS[n % WAYS.length] ?? 0;
    const spin = Math.max(0, 1 - age / (AIM * 0.6)) ** 2;
    const back = age < AIM ? 5 * Math.sin((age / AIM) * Math.PI) : 0;
    const far = 66 + back - Math.max(0, age - AIM) * THROW;
    const x = spot.x - Math.cos(way) * far;
    const y = spot.y - Math.sin(way) * far;
    cue(w, "scalpel", start + AIM, 0.45, Math.cos(way) * 0.6);
    const hot = age > AIM * 0.9;
    w.over.push(() => {
      if (!hot) w.p.line(x, y, spot.x, spot.y, C.joint);
      blade(w, x, y, way + spin * 7, 11, hot);
    });
    if (hot) w.threats.push({ kind: "blade", x, y, angle: way, long: 11 });
  }
}

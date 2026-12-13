import { type Random, seeded } from "../core/random";
import { indices } from "../core/range";
import { grain, type Pt } from "./ink";
import { pick } from "./pick";

export function pen(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  seed: number,
  weight = 1,
) {
  const rand: Random = seeded(seed);
  const X = (p: Pt): number => cx + p[0] * unit;
  const Y = (p: Pt): number => cy + p[1] * unit;
  const wob = (a: number): number => (rand() - 0.5) * 2 * a;
  function smooth(points: Pt[], w: number, ink: string, alpha: number, shake: number): void {
    g.strokeStyle = ink;
    g.globalAlpha = alpha;
    g.lineWidth = w;
    g.lineCap = "round";
    g.lineJoin = "round";
    const p = points.map(([x, y]): Pt => [x + wob(shake), y + wob(shake)]);
    const first = p[0];
    if (!first) return;
    g.beginPath();
    g.moveTo(X(first), Y(first));
    for (const i of indices(1, p.length - 1)) {
      const a = pick(p, i);
      const b = pick(p, i + 1);
      g.quadraticCurveTo(X(a), Y(a), (X(a) + X(b)) / 2, (Y(a) + Y(b)) / 2);
    }
    const last = pick(p, p.length - 1);
    g.lineTo(X(last), Y(last));
    g.stroke();
    g.globalAlpha = 1;
  }
  const self = {
    rand,
    wob,
    line(points: Pt[], ink: string, w = 0.05): void {
      const px = w * unit * weight;
      smooth(points, px, ink, 0.8, 0.006);
      smooth(points, px * 0.72, ink, 0.7, 0.012);
      smooth(points, px * 0.3, ink, 0.6, 0.026);
    },
    poly(points: Pt[], ink: string, w = 0.05): void {
      const out: Pt[] = [];
      for (const i of indices(0, points.length - 1)) {
        const a = pick(points, i);
        const b = pick(points, i + 1);
        const n = [wob(0.012), wob(0.012)];
        for (const t of [0, 0.04, 0.5, 0.96])
          out.push([
            a[0] + (b[0] - a[0]) * t + (t === 0.5 ? (n[0] ?? 0) : 0),
            a[1] + (b[1] - a[1]) * t + (t === 0.5 ? (n[1] ?? 0) : 0),
          ]);
      }
      out.push(pick(points, points.length - 1));
      self.line(out, ink, w);
    },
    ring(x: number, y: number, rx: number, ry: number, n = 16, over = 2): Pt[] {
      const from = rand() * 6.28;
      const lump = wob(0.06);
      const out: Pt[] = [];
      for (const i of indices(0, n + over + 1)) {
        const a = from + (i / n) * Math.PI * 2;
        const r = 1 + Math.sin(a * 2 + lump * 40) * 0.035 + wob(0.02);
        out.push([x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]);
      }
      return out;
    },

    fill(shape: Pt[], ink: string, w = 0.055, angle = -0.7, gap = 0.8): void {
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      const r = shape.map(([x, y]): Pt => [x * ca + y * sa, -x * sa + y * ca]);
      const ys = r.map((p) => p[1]);
      const top = Math.min(...ys);
      const low = Math.max(...ys);
      const runs: Pt[][] = [];
      const live = { flip: false };
      const back = ([x, y]: Pt): Pt => [x * ca - y * sa, x * sa + y * ca];
      for (const at = { y: top + w * 0.4 }; at.y < low; at.y += w * gap * (0.8 + rand() * 0.4)) {
        const hits: number[] = [];
        for (const i of indices(0, r.length)) {
          const a = pick(r, i);
          const b = pick(r, (i + 1) % r.length);
          if (a[1] <= at.y !== b[1] <= at.y)
            hits.push(a[0] + ((at.y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        }
        if (hits.length < 2) continue;
        hits.sort((a, b) => a - b);
        live.flip = !live.flip;
        for (const walk = { k: 0 }; walk.k + 1 < hits.length; walk.k += 2) {
          const l = (hits[walk.k] ?? 0) + wob(w * 0.45);
          const h = (hits[walk.k + 1] ?? 0) + wob(w * 0.45);
          const known = runs[walk.k];
          const run = known ?? [];
          if (!known) runs[walk.k] = run;
          run.push(
            back(live.flip ? [h, at.y] : [l, at.y]),
            back(live.flip ? [l, at.y + wob(w * 0.3)] : [h, at.y + wob(w * 0.3)]),
          );
        }
      }
      const px = w * unit * weight;
      g.strokeStyle = ink;
      g.lineJoin = "round";
      g.lineCap = "round";
      for (const run of runs)
        if (run)
          for (const [k, a] of [
            [1, 0.72],
            [0.55, 0.5],
          ] as const) {
            g.globalAlpha = a;
            g.lineWidth = px * k;
            g.beginPath();
            run.forEach((p, i) => {
              i ? g.lineTo(X(p) + wob(px * 0.1), Y(p) + wob(px * 0.1)) : g.moveTo(X(p), Y(p));
            });
            g.stroke();
          }
      g.globalAlpha = 1;
    },
  };
  return self;
}
export type Pen = ReturnType<typeof pen>;
export function tooth(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  strength = 0.5,
): void {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.globalCompositeOperation = "destination-out";
  const p = g.createPattern(grain(strength), "repeat");
  if (p) {
    g.fillStyle = p;
    g.fillRect(x, y, w, h);
  }
  g.restore();
}
export const spiky = (
  p: Pen,
  cx: number,
  cy: number,
  R: number,
  r: number,
  n = 5,
  turn = -Math.PI / 2,
): Pt[] => {
  const out: Pt[] = [];
  for (const i of indices(0, n * 2 + 1)) {
    const a = turn + (i / (n * 2)) * Math.PI * 2;
    const k = (i % 2 ? r : R) * (1 + p.wob(0.05));
    out.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k]);
  }
  return out;
};

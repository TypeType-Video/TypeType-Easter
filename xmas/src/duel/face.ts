import { indices, rangeTo } from "../core/range";
import { C, type Paint } from "./paint";

export type Face = {
  lid: number;
  low: number;
  slant: number;
  pupil: number;
  lookX: number;
  lookY: number;
  glow: number;
  wide: number;
  curve: number;
  open: number;
  teeth: number;
  tilt: number;
  puff: number;
};

export const CALM: Readonly<Face> = {
  lid: 0.3,
  low: 0,
  slant: 0,
  pupil: 2,
  lookX: 0,
  lookY: 0.4,
  glow: 0,
  wide: 15,
  curve: 1,
  open: 5,
  teeth: 1,
  tilt: 0,
  puff: 0,
};

function eye(p: Paint, cx: number, cy: number, side: number, f: Face, accent: string): void {
  const rx = 9;
  const ry = 8;
  p.ellipse(cx, cy, rx, ry, C.k);
  const x = cx + f.lookX * 4;
  const y = cy + f.lookY * 3;
  const lit = f.glow > 0.4 && side > 0;
  if (lit) {
    p.ellipse(x, y, f.pupil + 2, f.pupil + 2, accent);
    p.ellipse(x, y, Math.max(1, f.pupil), Math.max(1, f.pupil), C.k);
    p.ellipse(x, y, 1, 1, C.w);
  } else if (f.pupil > 0.4) p.ellipse(x, y, f.pupil, f.pupil, C.w);
  for (const i of rangeTo(-rx, rx)) {
    const reach = Math.sqrt(Math.max(0, 1.05 - (i * i) / (rx * rx))) * ry;
    const drop = f.lid * 2 * ry - i * side * f.slant * -0.6;
    const top = Math.min(2 * reach, Math.max(0, drop - (ry - reach)));
    const rise = Math.min(2 * reach, Math.max(0, f.low * 2 * ry - (ry - reach)));
    if (top > 0.5) {
      p.rect(cx + i, cy - reach - 1, 1, top + 1, C.w);
      p.rect(cx + i, cy - reach + top - 1, 1, 2, C.k);
    }
    if (rise > 0.5) {
      p.rect(cx + i, cy + reach - rise + 1, 1, rise + 1, C.w);
      p.rect(cx + i, cy + reach - rise, 1, 1, C.k);
    }
  }
}

function grin(p: Paint, cx: number, cy: number, f: Face): void {
  const wide = Math.round(f.wide);
  const open = Math.max(1, Math.round(f.open));
  for (const i of rangeTo(-wide, wide)) {
    const k = i / wide;
    const bend = -f.curve * 5 * k * k;
    const round = Math.sqrt(Math.max(0, 1 - k ** 6));
    const top = Math.round(cy + bend);
    const high = Math.max(1, Math.round(open * round));
    p.rect(cx + i, top - 1, 1, high + 2, C.k);
    if (f.teeth > 0.5 && high > 2 && Math.abs(i) < wide - 1) {
      const gap = ((i % 4) + 4) % 4 === 2;
      if (!gap) p.rect(cx + i, top, 1, high, C.w);
      if (high > 5 && !gap) p.rect(cx + i, top + Math.round(high / 2), 1, 1, C.k);
    }
  }
  if (f.teeth <= 0.5 || f.curve < 0.5) return;
  for (const side of [-1, 1]) {
    const x = cx + side * (wide + 1);
    const y = cy - f.curve * 5;
    for (const k of indices(0, 3)) p.px(x + side * (k === 1 ? 1 : 0), y - 2 + k, C.k);
  }
}

export function drawFace(p: Paint, x: number, y: number, f: Face, accent: string): void {
  const lean = f.tilt * 5;
  eye(p, x - 14, y - 6 - lean, -1, f, accent);
  eye(p, x + 14, y - 6 + lean, 1, f, accent);
  p.rect(x - 1, y + 2, 2, 2, C.k);
  grin(p, x + lean * 0.4, y + 9, f);
  if (f.puff < 0.4) return;
  for (const side of [-1, 1]) {
    p.rect(x + side * 22 - 1, y + 5, 3, 1, C.k);
    p.rect(x + side * 20 - 1, y + 8, 3, 1, C.k);
  }
}

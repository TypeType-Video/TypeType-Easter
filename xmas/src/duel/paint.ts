import { indices } from "../core/range";
import { H, W } from "../finale/flat";

export const C = {
  k: "#000000",
  w: "#ffffff",
  r: "#e23b5a",
  y: "#f2d24b",
  b: "#4a86ff",
  g: "#3fd6a0",
  o: "#ff8a3c",
  dim: "#6f747c",
  faint: "#34373d",
  steel: "#7a848e",
  joint: "#4a525c",
  rim: "#c7d0d8",
} as const;
export const LX = 192;

export type Paint = {
  g: CanvasRenderingContext2D;
  rect(x: number, y: number, w: number, h: number, c: string): void;
  px(x: number, y: number, c: string): void;
  ellipse(cx: number, cy: number, rx: number, ry: number, c: string): void;
  line(x0: number, y0: number, x1: number, y1: number, c: string, w?: number): void;
};

export function createPaint(g: CanvasRenderingContext2D): Paint {
  const p: Paint = {
    g,
    rect(x, y, w, h, c) {
      p.g.fillStyle = c;
      p.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    },
    px: (x, y, c) => p.rect(x, y, 1, 1, c),
    ellipse(cx, cy, rx, ry, c) {
      p.g.fillStyle = c;
      for (const j of indices(0, Math.floor(2 * ry) + 1)) {
        const y = j - ry;
        const half = Math.floor(rx * Math.sqrt(Math.max(0, 1.05 - (y * y) / (ry * ry))));
        p.g.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2 + 1, 1);
      }
    },
    line(x0, y0, x1, y1, c, w = 1) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      p.g.fillStyle = c;
      for (const i of indices(0, n + 1))
        p.g.fillRect(
          Math.round(x0 + ((x1 - x0) * i) / n - (w >> 1)),
          Math.round(y0 + ((y1 - y0) * i) / n - (w >> 1)),
          w,
          w,
        );
    },
  };
  return p;
}

export function tube(
  p: Paint,
  points: readonly (readonly [number, number])[],
  wide: number,
  color: string = C.w,
): void {
  for (const [w, c] of [
    [wide, color],
    [wide - 2, C.k],
  ] as const)
    points.slice(1).forEach(([x, y], i) => {
      const [a, b] = points[i] ?? [x, y];
      p.line(a, b, x, y, c, w);
    });
}

export function dashes(p: Paint, x: number, y: number, w: number, h: number, c: string): void {
  for (const i of indices(0, Math.ceil(w / 5))) {
    p.rect(x + i * 5, y, Math.min(3, w - i * 5), 1, c);
    p.rect(x + i * 5, y + h - 1, Math.min(3, w - i * 5), 1, c);
  }
  for (const i of indices(0, Math.ceil(h / 5))) {
    p.rect(x, y + i * 5, 1, Math.min(3, h - i * 5), c);
    p.rect(x + w - 1, y + i * 5, 1, Math.min(3, h - i * 5), c);
  }
}

export function clear(p: Paint): void {
  p.rect(0, 0, W, H, C.k);
}

export function drawPill(p: Paint, x: number, y: number, c: string = C.r): void {
  p.rect(x - 3, y - 2, 3, 5, c);
  p.rect(x, y - 2, 3, 5, C.w);
}

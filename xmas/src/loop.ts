import { seeded } from "./core/random";
import { rangeTo, times } from "./core/range";
import { readStored, store } from "./core/storage";

const LOOPS = "noel.loops";
const SHOWN = 40;
const STROKE_STEPS = 8;
const STROKES = [
  [9, "rgba(58, 44, 33, 0.55)"],
  [5, "#160e09"],
  [2, "#070403"],
] as const;

export function loops(): number {
  return Number(readStored("local", LOOPS) ?? 0) || 0;
}

export function countLoop(): number {
  const n = loops() + 1;
  store("local", LOOPS, String(n));
  return n;
}

export function tallyCanvas(count: number, seed: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  const rand = seeded(seed);
  function stroke(x0: number, y0: number, x1: number, y1: number): void {
    if (!g) return;
    for (const [width, shade] of STROKES) {
      g.strokeStyle = shade;
      g.lineWidth = width * (0.8 + rand() * 0.4);
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(x0, y0);
      for (const k of rangeTo(1, STROKE_STEPS)) {
        const t = k / STROKE_STEPS;
        g.lineTo(x0 + (x1 - x0) * t + (rand() - 0.5) * 3, y0 + (y1 - y0) * t + (rand() - 0.5) * 3);
      }
      g.stroke();
    }
  }
  times(Math.min(count, SHOWN), (i) => {
    const group = Math.floor(i / 5);
    const inGroup = i % 5;
    const gx = 30 + (group % 6) * 78;
    const gy = 40 + Math.floor(group / 6) * 110;
    if (inGroup < 4) {
      const x = gx + inGroup * 14 + (rand() - 0.5) * 4;
      stroke(x, gy + rand() * 6, x + (rand() - 0.5) * 8, gy + 70 + rand() * 8);
    } else stroke(gx - 8, gy + 52 + rand() * 6, gx + 58, gy + 18 + rand() * 6);
  });
  return canvas;
}

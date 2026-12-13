import { indices } from "../core/range";
import { hash } from "./hash";
import type { Screen } from "./pixel";

export function shell(
  { paint: p }: Screen,
  cx: number,
  cy: number,
  yaw: number,
  pitch: number,
  wide: number,
  tall: number,
): void {
  const bx = cx - yaw * 4;
  const by = cy + pitch * 3;
  p.ellipse(bx, by, 41, 29, "#15181d");
  p.ellipse(bx, by, 40, 28, "#3a424c");
  p.ellipse(bx - 1, by - 2, 38, 26, "#4a525c");
  for (const i of indices(0, 7)) p.rect(bx - 18 + i * 6, by + 21, 3, 6, "#23272d");
  p.ellipse(cx, cy, wide + 1, tall + 1, "#15181d");
  p.ellipse(cx, cy, wide, tall, "#8a949e");
  p.ellipse(cx, cy - 1, wide - 1, tall - 1, "#aeb8c2");
  p.ellipse(cx - 1, cy - 2, wide - 3, tall - 3, "#c7d0d8");
  for (const i of indices(0, 44))
    p.px(cx - 27 + i * 1.2, cy - tall + 1 + Math.abs(i - 22) * 0.24, "#f6fafd");
  for (const i of indices(0, 46)) {
    const a = (i / 46) * 6.283;
    const h = hash(i * 3.1);
    const x = cx + Math.cos(a) * (wide - 2 - h * 3);
    const y = cy + Math.sin(a) * (tall - 2 - h * 3);
    if (h > 0.62) p.px(x, y, h > 0.85 ? "#8a5a34" : "#8a949e");
    if (i % 6 === 0) {
      p.px(x, y, "#59636e");
      p.px(x - 1, y - 1, "#f6fafd");
    }
  }
  for (const i of indices(0, 16)) {
    const h = hash(i * 7.7);
    const x = cx + wide * (0.25 + 0.6 * h) * (i % 3 ? 1 : -1);
    const y = cy + tall * Math.sqrt(Math.max(0, 1 - ((x - cx) / wide) ** 2)) - 2 - (i % 3);
    p.rect(x, y, 1 + Math.floor(h * 2), 1 + Math.floor(hash(i) * 4), i % 2 ? "#7a1020" : "#a82034");
  }
}

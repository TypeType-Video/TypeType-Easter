import { indices, rangeTo } from "../core/range";
import { hash } from "./hash";
import { shell } from "./head-shell";
import { HEAD, JAW } from "./head-size";
import { K } from "./metal";
import type { Mood } from "./mood";
import type { Screen } from "./pixel";
import { blinkAt, eye, mouth, RAW } from "./stare";

const RIM = 8;
const ring = (i: number): number => Math.PI * (0.08 + (i * 0.84) / (RIM - 1)) + Math.PI;

export function paintHead(
  screen: Screen,
  m: Mood,
  yaw: number,
  pitch: number,
  lit: readonly number[],
  gape: number,
): void {
  const { paint: p, texture, w, h } = screen;
  const cx = w / 2;
  const cy = HEAD.cy;
  const fx = cx + yaw * 3;
  const fy = cy - pitch * 2.5;
  const wide = 39 - Math.abs(yaw) * 2;
  const tall = 27 - Math.abs(pitch) * 1.5;
  const g = p.g;
  const drop = Math.round(gape * JAW);
  const line = cy + 9;
  g.clearRect(0, 0, w, h);

  for (const s of [-1, 1]) {
    const x = cx + s * (41 - Math.abs(yaw)) - yaw * 2;
    p.rect(x - 6, cy - 14, 13, 30, K);
    p.rect(x - 5, cy - 13, 11, 28, "#59636e");
    p.rect(x - 5, cy - 13, 3, 28, "#8d98a3");
    for (const y of [-9, 1, 11]) p.rect(x + 2, cy + y, 2, 2, K);
  }
  const part = (low: boolean): void => {
    g.save();
    g.beginPath();
    if (low) g.rect(0, line + drop, w, h);
    else g.rect(0, 0, w, line);
    g.clip();
    const y = low ? cy + drop : cy;
    shell(screen, cx, y, yaw, pitch, wide, tall);
    const ix = cx + yaw * 1.2;
    const iy = y + 2 - pitch;
    const rx = wide - 7;
    const ry = tall - 7;
    p.ellipse(ix, iy, rx + 2, ry + 2, "#59636e");
    p.ellipse(ix, iy, rx + 1, ry + 1, "#15181d");
    p.ellipse(ix, iy, rx, ry, "#0d0f12");
    if (!low) for (const i of indices(0, 9)) p.px(ix - rx + 5 + i, iy - 6 - i * 0.8, "#2a3038");
    g.restore();
  };
  if (drop > 0) {
    for (const s of [-1, 1]) {
      const x = cx + s * (wide - 8);
      p.rect(x - 4, line - 8, 9, drop + 16, K);
      p.rect(x - 3, line - 8, 7, drop + 16, "#59636e");
      p.rect(x - 1, line - 8, 3, drop + 16, "#eef4fa");
      p.rect(x - 3, line - 2, 7, 4, "#c7d0d8");
    }
    p.rect(cx - wide + 13, line - 2, (wide - 13) * 2, drop + 4, "#3d0912");
  }
  part(false);
  part(true);
  const look = { x: m.x, y: m.y };
  const close = Math.max(m.squint, m.stare > 0.4 ? 0 : blinkAt(m.t));
  const up = Math.round(gape * 3);
  for (const s of [-1, 1]) {
    const x = fx + s * (14 - Math.abs(yaw) * 0.9);
    const y = fy - 3 - up;
    p.ellipse(x, y, 11, 10, "#3a4048");
    p.ellipse(x, y, 9, 8, "#161a1f");
    eye(p, x, y, look, close, m.stare > 0.5 || gape > 0.2);
    if (m.stare > 0.5)
      for (const k of indices(0, 4)) {
        const d = (m.t * 30 + k * 9 + (s > 0 ? 5 : 0)) % 30;
        p.px(x + (k % 2) * s * 3 - s, y + 7 + d, d < 18 ? "#fff6c0" : "#8a7a40");
      }
  }
  if (gape <= 0.02)
    mouth(
      p,
      fx,
      fy + 6 - Math.round(m.open * 0.4),
      Math.max(m.stare * 0.75, 0.05 * m.open),
      Math.min(6, m.open),
      RAW,
    );
  else {
    const half = Math.round(13 + gape * 15);
    const top = line - 3 - Math.round(gape * 3);
    const low = line + drop + 5 + Math.round(gape * 4);
    const n = low - top;
    const row = (j: number): number =>
      Math.round(half * Math.max(0, 1 - (Math.abs(j / n - 0.5) * 2) ** 3.2) ** 0.5);
    for (const j of rangeTo(-2, n + 2)) {
      const q = row(Math.max(0, Math.min(n, j))) + 2;
      p.rect(fx - q, top + j, q * 2 + 1, 1, j < 1 || j > n - 1 ? "#d0465c" : "#8a1c2e");
    }
    g.globalCompositeOperation = "destination-out";
    for (const j of rangeTo(0, n)) {
      const q = row(j);
      p.rect(fx - q, top + j, q * 2 + 1, 1, "#000");
    }
    g.globalCompositeOperation = "source-over";
    for (const down of [true, false])
      for (const i of rangeTo(-3, 3)) {
        const tw = Math.max(3, Math.round(half / 4.3));
        const x = fx + i * (tw + 1) - (tw >> 1);
        const k = Math.abs(i) / 3.6;
        const len = Math.round(
          (5 + gape * 5) * (1 - 0.35 * k) * (0.8 + 0.4 * hash(i + (down ? 3 : 9))),
        );
        const y0 = down
          ? top + Math.round(k * k * n * 0.16)
          : low - Math.round(k * k * n * 0.16) - len;
        if (i === (down ? 2 : -1)) continue;
        p.rect(x - 1, y0 - (down ? 1 : 0), tw + 2, len + 1, "#2a0a10");
        p.rect(x, y0, tw, len, "#d8cbb0");
        p.rect(x, y0, Math.max(1, tw - 2), len, "#efe6d2");
        p.rect(x, y0, 1, len, "#fffaf0");
        p.rect(x, down ? y0 : y0 + len - 2, tw, 2, "#b59a6c");
      }
  }
  for (const i of indices(0, RIM)) {
    const a = ring(i);
    const x = cx + Math.cos(a) * (wide - 3);
    const y = cy + Math.sin(a) * (tall - 2.5);
    const k = lit[i] ?? 0;
    p.ellipse(x, y, 3, 3, "#23272d");
    if (k < 0) {
      p.ellipse(x, y, 1, 1, "#0d0f12");
      continue;
    }
    p.ellipse(x, y, 2, 2, k > 0.66 ? "#fff6c0" : k > 0.33 ? "#f2d24b" : "#8a6a2c");
    if (k > 0.5) p.px(x, y, "#ffffff");
    if (m.stare > 0.5 && k > 0.3) {
      p.ellipse(x, y, 3, 3, "#f2ece0");
      p.rect(x + Math.sign(m.x), y, 2, 2, "#000");
    }
  }
  texture.needsUpdate = true;
}

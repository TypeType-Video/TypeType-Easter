import { indices, range } from "../core/range";
import type { Paint } from "../duel/paint";
import type { Bone } from "./bones";
import { hash } from "./hash";
import { BLOOD, COLD, K, STEEL } from "./metal";
import { NEAR, PX, screen } from "./pixel";

const tone = (p: readonly string[], k: number): string =>
  p[Math.max(0, Math.min(p.length - 1, Math.round(k)))] ?? K;
type Look = { steel: readonly string[]; hose: string; band: boolean; seed: number; gore: number };

function bone(p: Paint, o: Bone, l: Look): void {
  const { x, y, w, h } = o;
  const hose = Math.max(1, Math.round(w * 0.16));
  const body = w - hose - 1;
  const mid = Math.round(h * 0.56);
  const thin = Math.max(3, Math.round(body * 0.5));
  const inset = Math.floor((body - thin) / 2);
  const tube = (x0: number, wide: number, y0: number, y1: number, lift: number): void => {
    for (const j of range(y0, y1)) {
      p.rect(x + x0, y + j, 1, 1, K);
      p.rect(x + x0 + wide - 1, y + j, 1, 1, K);
      for (const i of indices(1, wide - 1)) {
        const k = i / (wide - 1);
        const shine = 3.4 * Math.exp(-(((k - 0.32) / 0.22) ** 2)) + 0.6 * (1 - k) + lift;
        const dither = (i + j) % 2 ? 0.28 : -0.28;
        const worn = hash(l.seed + i * 13 + Math.floor(j / 3) * 7) > 0.9 ? -0.9 : 0;
        p.px(x + x0 + i, y + j, tone(l.steel, shine + dither + worn));
      }
    }
  };
  for (const j of indices(2, h - 2)) {
    const s = Math.round(Math.sin((j / h) * 9 + l.seed) * 0.6);
    p.rect(x + body + s, y + j, hose, 1, j % 4 === 0 ? K : l.hose);
  }
  tube(inset, thin, mid - 2, h - 3, 1.3);
  tube(0, body, 0, mid, 0);
  tube(0, body, h - Math.round(h * 0.16), h, 0);
  const ring = (j: number, n: number): void => {
    p.rect(x, y + j, body, n, K);
    p.rect(x + 1, y + j + 1, body - 2, Math.max(1, n - 2), l.steel[3] ?? K);
    p.rect(
      x + 1,
      y + j + 1,
      Math.max(1, Math.round(body * 0.3)),
      Math.max(1, n - 2),
      l.steel[4] ?? K,
    );
  };
  ring(mid - 4, 4);
  ring(2, 3);
  ring(h - Math.round(h * 0.16) - 1, 3);
  if (l.band)
    for (const j of indices(0, 6))
      for (const i of indices(1, body - 1))
        p.px(x + i, y + Math.round(h * 0.2) + j, (i + j) % 6 < 3 ? "#f2c230" : K);
  for (const j of [0.12, 0.44]) {
    p.rect(x + 2, y + Math.round(h * j), 1, 1, K);
    p.rect(x + body - 3, y + Math.round(h * j), 1, 1, K);
  }
  for (const i of indices(0, l.gore)) {
    const a = hash(l.seed + i * 3.3);
    const b = hash(l.seed + i * 7.7);
    const j = Math.round(h * (0.62 + 0.36 * a));
    const run = 1 + Math.floor(b * 4);
    p.rect(
      x + inset + Math.floor(b * thin),
      y + j,
      1 + Math.floor(a * 2),
      run,
      BLOOD[Math.floor(b * 3)] ?? K,
    );
  }
}
export const sheet = screen(128, 128);
export const BONES = {
  climb: { x: 0, y: 0, w: 11, h: 59, px: PX },
  climbLow: { x: 12, y: 0, w: 10, h: 59, px: PX },
  throw: { x: 24, y: 0, w: 9, h: 42, px: PX },
  throwLow: { x: 34, y: 0, w: 8, h: 42, px: PX },
  neck: { x: 44, y: 0, w: 7, h: 59, px: PX },
  small: { x: 52, y: 0, w: 6, h: 20, px: PX },
  pin: { x: 0, y: 60, w: 17, h: 66, px: NEAR * 1.2 },
  pinLow: { x: 18, y: 60, w: 15, h: 66, px: NEAR * 1.2 },
  strand: { x: 60, y: 0, w: 5, h: 59, px: PX * 0.7 },
} satisfies Record<string, Bone>;
bone(sheet.paint, BONES.climb, { steel: STEEL, hose: "#7a1020", band: true, seed: 3, gore: 3 });
bone(sheet.paint, BONES.climbLow, {
  steel: STEEL,
  hose: "#7a1020",
  band: false,
  seed: 9,
  gore: 12,
});
bone(sheet.paint, BONES.throw, { steel: STEEL, hose: "#2c5878", band: false, seed: 5, gore: 2 });
bone(sheet.paint, BONES.throwLow, {
  steel: STEEL,
  hose: "#2c5878",
  band: false,
  seed: 14,
  gore: 4,
});
bone(sheet.paint, BONES.neck, { steel: COLD, hose: "#2f6fd0", band: false, seed: 21, gore: 0 });
bone(sheet.paint, BONES.small, { steel: COLD, hose: "#2f6fd0", band: false, seed: 2, gore: 0 });
bone(sheet.paint, BONES.pin, { steel: STEEL, hose: "#a82034", band: true, seed: 31, gore: 26 });
bone(sheet.paint, BONES.pinLow, { steel: STEEL, hose: "#a82034", band: false, seed: 37, gore: 14 });
for (const j of indices(0, 59)) {
  const e = Math.abs(j / 29 - 1);
  const w = e > 0.85 ? 5 : e > 0.6 ? 4 : 3;
  const x = 60 + Math.floor((5 - w) / 2);
  sheet.paint.rect(x, j, w, 1, "#3d0912");
  sheet.paint.rect(x + 1, j, w - 2, 1, j % 7 ? "#8a1c2e" : "#d0465c");
}
sheet.texture.needsUpdate = true;

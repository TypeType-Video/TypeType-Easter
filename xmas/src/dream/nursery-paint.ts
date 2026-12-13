import * as THREE from "three";
import { seeded } from "../core/random";
import { indices } from "../core/range";
import { drawing } from "./brush";
import { INK, type Pt } from "./ink";
import { pen, tooth } from "./pen";
import { pick } from "./pick";

export function flakes(): THREE.Texture {
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  const rand = seeded(21);
  c.width = 1024;
  c.height = 512;
  if (g)
    for (const ox of [256, 768]) {
      g.save();
      g.translate(ox, 256);
      g.fillStyle = "#fff";
      for (const _ of indices(0, 6)) {
        g.rotate(Math.PI / 3);
        for (const m of [1, -1]) {
          g.save();
          g.scale(1, m);
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(236, 0);
          g.lineTo(214, 34);
          g.lineTo(170, 30);
          g.lineTo(186, 82);
          g.lineTo(130, 74);
          g.lineTo(0, 0);
          g.fill();
          g.restore();
        }
      }
      g.globalCompositeOperation = "destination-out";
      const cuts = [0, 1, 2, 3].map(
        () => [50 + rand() * 120, rand() * 24, 9 + rand() * 13] as const,
      );
      for (const _ of indices(0, 6)) {
        g.rotate(Math.PI / 3);
        for (const m of [1, -1])
          for (const [x, y, r] of cuts) {
            g.beginPath();
            g.moveTo(x - r, y * m);
            g.lineTo(x, y * m - r);
            g.lineTo(x + r, y * m);
            g.lineTo(x, y * m + r);
            g.fill();
          }
      }
      g.restore();
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function seaMural(): THREE.Texture {
  const w = 3072;
  const h = 854;
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.premultiplyAlpha = true;
  if (!g) return t;
  const p = pen(g, 0, 0, h, 12);
  const W = w / h;
  const inks = [INK.sky, INK.blue, "#3fb7d8", INK.blue];
  for (const k of indices(0, 4)) {
    const y = 0.62 + k * 0.1;
    const s: Pt[] = [[-0.05, 1.05]];
    for (const i of indices(0, 44 + 1))
      s.push([
        (i / 44) * (W + 0.1) - 0.05,
        y + (i % 2 ? 0.02 : -0.02) + Math.sin(i * 0.5 + k) * 0.012,
      ]);
    s.push([W + 0.05, 1.05]);
    p.fill(s, pick(inks, k), 0.026, -0.25 + k * 0.2, 0.78);
    p.line(s.slice(1, -1), k % 2 ? INK.sky : INK.blue, 0.016);
  }
  tooth(g, 0, 0, w, h, 0.3);
  for (const [cell, x, y, s] of [
    ["boat", 0.55, 0.3, 0.42],
    ["fish", 1.22, 0.72, 0.2],
    ["fish", 2.1, 0.8, 0.16],
    ["fish", 3.2, 0.74, 0.22],
    ["rainbow", 1.62, 0.12, 0.5],
    ["house", 2.06, 0.43, 0.2],
  ] as const)
    g.drawImage(drawing(cell, 420, x * 31), (x - s / 2) * h, y * h, s * h, s * h);
  const b = pen(g, 0, 0, h, 18);
  for (const [x, y] of [
    [0.3, 0.16],
    [0.42, 0.1],
    [1.1, 0.12],
    [2.2, 0.14],
    [2.34, 0.2],
  ] as const)
    b.line(
      [
        [x - 0.035, y - 0.02],
        [x - 0.012, y - 0.025],
        [x, y],
        [x + 0.014, y - 0.026],
        [x + 0.036, y - 0.02],
      ],
      INK.blue,
      0.008,
    );
  t.needsUpdate = true;
  return t;
}

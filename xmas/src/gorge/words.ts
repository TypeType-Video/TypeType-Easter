import * as THREE from "three";
import { indices } from "../core/range";
import { t } from "../i18n";
import type { Pair } from "../i18n/pair";

const LINES: readonly (readonly [number, number, Pair])[] = [
  [8.1, 10.4, t.awake],
  [44.1, 46.2, t.heart],
  [52.1, 54.2, t.hand],
  [64.1, 66.6, t.bottom],
];
export const BUBBLE = { w: 132, h: 34 };
const SHARP = 4;
export function createWords(): { texture: THREE.CanvasTexture; say(bar: number): number } {
  const c = document.createElement("canvas");
  c.width = BUBBLE.w * SHARP;
  c.height = BUBBLE.h * SHARP;
  const g = c.getContext("2d");
  if (!g) throw new Error("no 2d canvas");
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const was = { key: "" };
  return {
    texture,
    say(bar) {
      const l = LINES.find((o) => bar >= o[0] && bar < o[1]);
      if (!l) return 0;
      const [first, second] = l[2];
      const n = Math.floor((bar - l[0]) * (240 / 136) * 18 * t.pace);
      const a = first.slice(0, n);
      const b = second.slice(0, Math.max(0, n - first.length));
      const key = `${a}|${b}`;
      if (key !== was.key) {
        was.key = key;
        const tall = second ? BUBBLE.h : 22;
        g.font = `${t.size(9)}px "Pixelify Sans", monospace`;
        const long =
          Math.ceil(Math.max(g.measureText(first).width, g.measureText(second).width)) + 15;
        g.setTransform(SHARP, 0, 0, SHARP, 0, 0);
        g.clearRect(0, 0, BUBBLE.w, BUBBLE.h);
        g.fillStyle = "#f4f1ea";
        g.fillRect(6, 0, long, tall);
        for (const i of indices(0, 6)) g.fillRect(i, 12 - Math.floor(i / 2), 1, 1 + i);
        g.fillStyle = "#111";
        g.fillText(a, 13, 14);
        g.fillText(b, 13, 27);
        texture.needsUpdate = true;
      }
      return Math.min(1, (bar - l[0]) / 0.04, (l[1] - bar) / 0.08);
    },
  };
}

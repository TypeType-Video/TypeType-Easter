import * as THREE from "three";
import { range } from "../core/range";
import { t } from "../i18n";
import type { Pair } from "../i18n/pair";
import { HALF_BAR, lastSlab } from "./drag-time";

type Line = {
  readonly from: number;
  readonly to: number;
  readonly words: Pair;
  readonly x: number;
  readonly y: number;
};

const LINES: readonly Line[] = [
  { from: 3.7, to: 6, words: [t.awake[0], ""], x: 0.6, y: 0.64 },
  { from: 10.5, to: 12.7, words: t.hand, x: 0.08, y: 0.62 },
];
const BOX = { w: 140, h: 42 };
const SHARP = 4;
const SPEED = 18 * t.pace;

export type Words = {
  readonly texture: THREE.CanvasTexture;
  tell(t: number, low: THREE.Vector2, into: THREE.Vector4): void;
  dispose(): void;
};

export function createDragWords(): Words {
  const canvas = document.createElement("canvas");
  canvas.width = BOX.w * SHARP;
  canvas.height = BOX.h * SHARP;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("no 2d canvas");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  const was = { key: "" };
  const draw = ({ words: [a, b], x }: Line, shown: number): void => {
    const key = `${a}|${shown}`;
    if (key === was.key) return;
    was.key = key;
    g.setTransform(SHARP, 0, 0, SHARP, 0, 0);
    g.clearRect(0, 0, BOX.w, BOX.h);
    g.font = `${t.size(9)}px "Pixelify Sans", monospace`;
    const wide = Math.ceil(Math.max(g.measureText(a).width, g.measureText(b).width)) + 14;
    const high = b ? 32 : 19;
    g.fillStyle = "#000";
    g.fillRect(0, 0, wide + 2, high + 2);
    g.fillStyle = "#fff";
    g.fillRect(1, 1, wide, high);
    const tail = x > 0.5 ? 14 : wide - 20;
    for (const i of range(0, 7))
      g.fillRect(tail + i * (x > 0.5 ? -1 : 1) * 0.8, high + 1 + i, 7 - i, 1);
    g.fillStyle = "#000";
    g.fillText(a.slice(0, shown), 8, 14);
    g.fillText(b.slice(0, Math.max(0, shown - a.length)), 8, 27);
    texture.needsUpdate = true;
  };
  return {
    texture,
    tell(t, low, into) {
      const line = LINES.find(({ from, to }) => t >= from * HALF_BAR && t < to * HALF_BAR);
      if (!line) {
        into.set(-999, -999, 1, 1);
        return;
      }
      const age = t - line.from * HALF_BAR;
      draw(line, Math.floor(age * SPEED));
      const hit = Math.exp(-lastSlab(t) * 7);
      const pop = age < 0.07 ? 6 : age < 0.13 ? -2 : 0;
      const jitter = 7 * hit * Math.sin(t * 90);
      const x = Math.min(low.x * line.x, low.x - BOX.w - 2) + jitter;
      into.set(Math.round(x), Math.round(low.y * line.y + pop + jitter * 0.6), BOX.w, BOX.h);
    },
    dispose() {
      texture.dispose();
    },
  };
}

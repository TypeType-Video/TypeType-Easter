import * as THREE from "three";
import { seeded } from "../core/random";
import { indices } from "../core/range";
import { type Cell, drawing } from "./brush";
import type { Pt } from "./ink";
import { pen } from "./pen";

const WIDE = 1536;
const HIGH = 640;
const WHITE = "#f7f5ea";
const PINK = "#ff9db8";
const BLUE = "#8fd3ff";
const GREEN = "#b7ea86";
const SCENE: readonly (readonly [cell: Cell, x: number, y: number, size: number, turn: number])[] =
  [
    ["rainbow", 560, 190, 350, -0.03],
    ["sun", 150, 130, 220, 0.1],
    ["house", 265, 395, 330, -0.02],
    ["family", 610, 420, 320, 0.02],
    ["cat", 850, 465, 210, -0.05],
    ["boat", 1110, 180, 230, 0.06],
    ["butterfly", 850, 210, 150, 0.25],
    ["heart", 425, 250, 90, -0.2],
    ["star", 1330, 105, 130, 0.15],
    ["star", 960, 80, 80, -0.2],
    ["daisy", 1010, 500, 160, 0.04],
    ["tulip", 1105, 505, 150, -0.05],
  ];

function chalked(cell: Cell, size: number, seed: number): HTMLCanvasElement {
  const c = drawing(cell, size, seed);
  const g = c.getContext("2d");
  if (!g) return c;
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = "rgba(255,252,240,.42)";
  g.fillRect(0, 0, size, size);
  return c;
}

function playGrid(g: CanvasRenderingContext2D): void {
  const p = pen(g, 1335, 400, 130, 41);
  for (const at of [-0.34, 0.34]) {
    p.line(
      [
        [at, -1],
        [at + 0.03, 0],
        [at, 1],
      ],
      WHITE,
      0.05,
    );
    p.line(
      [
        [-1, at],
        [0, at + 0.03],
        [1, at],
      ],
      WHITE,
      0.05,
    );
  }
  for (const [x, y] of [
    [-0.68, -0.68],
    [0, 0],
    [0.68, 0.68],
    [0.68, -0.68],
  ] as const)
    for (const way of [1, -1])
      p.line(
        [
          [x - 0.2, y - 0.2 * way],
          [x + 0.2, y + 0.2 * way],
        ],
        PINK,
        0.07,
      );
  for (const [x, y] of [
    [0, -0.68],
    [-0.68, 0.68],
    [0.68, 0],
  ] as const)
    p.line(p.ring(x, y, 0.2, 0.2), BLUE, 0.07);
}

function grass(g: CanvasRenderingContext2D): void {
  const p = pen(g, 0, 0, HIGH, 12);
  const blades: Pt[] = Array.from(indices(0, 120), (i) => [
    0.04 + i * 0.0147,
    (i % 2 ? 0.885 : 0.93) + Math.sin(i * 0.9) * 0.01,
  ]);
  p.line(blades, GREEN, 0.012);
}

export function chalk(): THREE.Texture {
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  const rand = seeded(88);
  c.width = WIDE;
  c.height = HIGH;
  if (g) {
    g.fillStyle = "#2f5d4c";
    g.fillRect(0, 0, WIDE, HIGH);
    for (const _ of indices(0, 60)) {
      g.fillStyle = `rgba(255,255,255,${rand() * 0.018})`;
      g.beginPath();
      g.ellipse(rand() * WIDE, rand() * HIGH, 200, 60, rand() * 3, 0, 7);
      g.fill();
    }
    grass(g);
    SCENE.forEach(([cell, x, y, size, turn], i) => {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.globalAlpha = 0.92;
      g.drawImage(chalked(cell, size, 60 + i * 7), -size / 2, -size / 2);
      g.restore();
    });
    playGrid(g);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

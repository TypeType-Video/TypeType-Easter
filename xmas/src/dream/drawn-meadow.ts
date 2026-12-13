import { indices } from "../core/range";
import { stem } from "./drawn-garden";
import { around } from "./drawn-petals";
import { INK, type Pt } from "./ink";
import type { Pen } from "./pen";

export function bells(p: Pen): void {
  p.line(
    [
      [0.02, 0.92],
      [-0.05, 0.2],
      [0.02, -0.45],
      [0.24, -0.78],
      [0.44, -0.7],
    ],
    INK.green,
    0.05,
  );
  for (const [x, y, d] of [
    [0.46, -0.66, 1],
    [-0.02, -0.4, -1],
    [0.0, 0.0, 1],
    [-0.04, 0.28, -1],
  ] as const) {
    const cx = x + (Math.abs(x) > 0.3 ? 0 : d * 0.26);
    if (cx !== x)
      p.line(
        [
          [x, y - 0.1],
          [cx, y],
        ],
        INK.green,
        0.035,
      );
    const bell: Pt[] = [
      [cx - 0.06, y],
      [cx - 0.16, y + 0.12],
      [cx - 0.2, y + 0.3],
      [cx - 0.09, y + 0.24],
      [cx, y + 0.33],
      [cx + 0.09, y + 0.24],
      [cx + 0.2, y + 0.3],
      [cx + 0.16, y + 0.12],
      [cx + 0.06, y],
    ];
    p.fill(bell, "#8f86f0", 0.05, 1.4);
    p.line(bell, INK.purple, 0.035);
  }
}

export function lavender(p: Pen): void {
  for (const [x, top] of [
    [-0.34, -0.5],
    [0, -0.82],
    [0.36, -0.58],
  ] as const) {
    p.line(
      [
        [x * 0.2, 0.92],
        [x * 0.6, 0.4],
        [x, top],
      ],
      INK.green,
      0.04,
    );
    for (const i of indices(0, 9)) {
      const y = top + i * 0.085;
      const side = (i % 2 ? 1 : -1) * 0.065;
      const bud = p.ring(x - x * 0.04 * i + side, y, 0.085, 0.06, 8, 1);
      p.fill(bud, i % 3 ? "#a47be8" : "#c79cf5", 0.04, i);
    }
  }
}

export function dandelion(p: Pen): void {
  stem(p, -0.1);
  for (const i of indices(0, 30)) {
    const a = (i / 30) * 6.283;
    const tip = around(0, -0.42, 0.4 + p.wob(0.05), a);
    p.line([around(0, -0.42, 0.07, a), tip], "#dfe8ee", 0.02);
    p.fill(p.ring(tip[0], tip[1], 0.05, 0.05, 6, 1), INK.white, 0.03);
  }
  p.fill(p.ring(0, -0.42, 0.09, 0.09, 8), "#c9b78a", 0.04);
}

export function tuft(high: number, seeds: boolean) {
  return (p: Pen): void => {
    for (const i of indices(0, 11)) {
      const d = (i - 5) / 5;
      const top = 0.92 - high * (1 - 0.35 * Math.abs(d)) - p.rand() * 0.2;
      p.line(
        [
          [d * 0.22, 0.92],
          [d * 0.3, (0.92 + top) / 2],
          [d * 0.72 + p.wob(0.05), top],
        ],
        i % 3 ? INK.green : INK.lime,
        0.055,
      );
      if (seeds && i % 2) p.fill(p.ring(d * 0.72, top, 0.05, 0.13, 8, 1), "#e9c65b", 0.04, 1.3);
    }
  };
}

export function mushroom(p: Pen): void {
  const foot: Pt[] = [
    [-0.15, 0.1],
    [-0.2, 0.9],
    [0.2, 0.9],
    [0.15, 0.1],
  ];
  p.fill(foot, "#fff3dc", 0.06, 1.5, 0.6);
  p.line(foot, "#c9a97e", 0.035);
  const cap: Pt[] = [
    [-0.62, 0.14],
    [-0.52, -0.26],
    [-0.2, -0.52],
    [0.2, -0.52],
    [0.52, -0.26],
    [0.62, 0.14],
    [0, 0.22],
    [-0.62, 0.14],
  ];
  p.fill(cap, INK.red, 0.07, 0.3, 0.6);
  p.line(cap, "#b3232a", 0.045);
  for (const [x, y, r] of [
    [-0.28, -0.12, 0.1],
    [0.06, -0.3, 0.09],
    [0.32, -0.06, 0.11],
  ] as const)
    p.fill(p.ring(x, y, r, r, 8), INK.white, 0.045, 0, 0.5);
}

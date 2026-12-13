import * as THREE from "three";
import { seeded } from "../core/random";
import { indices } from "../core/range";
import type { Pt } from "./ink";
import { tooth } from "./pen";
import { RED } from "./white-play";

const SIDE = 768;
const BOX = 256;
const WIDTH = 20;
const STEP = 1.6;
const TIME = 4.2;
const REST = 34;

function corner(cx: number, cy: number, r: number, from: number, n: number): Pt[] {
  return Array.from(indices(0, n + 1), (i): Pt => {
    const a = ((from + (90 * i) / n) * Math.PI) / 180;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
}

const SET: Pt[] = [
  ...corner(216, 80, 8, -90, 5),
  ...corner(216, 200, 8, 0, 5),
  ...corner(40, 200, 8, 90, 5),
  ...corner(40, 80, 8, 180, 5),
  [216, 72],
];
const dot = (y: number): Pt[] =>
  Array.from(indices(0, 46), (i): Pt => {
    const r = Math.min(4.5, i * 0.15);
    return [188 + Math.cos(i * 0.55) * r, y + Math.sin(i * 0.55) * r];
  });
const STROKES: readonly Pt[][] = [
  SET,
  [
    [80, 24],
    [128, 72],
    [176, 24],
  ],
  [
    [152, 72],
    [152, 208],
  ],
  dot(116),
  dot(164),
];

type Mark = { readonly at: Pt; readonly from: Pt | null; readonly when: number };

function walked(): Mark[] {
  const out: Mark[] = [];
  const live = { way: 0 };
  for (const stroke of STROKES) {
    const last: { at: Pt | null } = { at: null };
    stroke.forEach((b, i) => {
      const a = stroke[i - 1] ?? b;
      const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.ceil(far / STEP));
      for (const k of indices(1, n + 1)) {
        const at: Pt = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
        live.way += far / n;
        out.push({ at, from: last.at, when: live.way });
        last.at = at;
      }
    });
    live.way += REST;
  }
  return out.map((m) => ({ ...m, when: (m.when / (live.way - REST)) * TIME }));
}

export function makeLogo() {
  const c = document.createElement("canvas");
  c.width = SIDE;
  c.height = SIDE;
  const g = c.getContext("2d");
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.premultiplyAlpha = true;
  const marks = walked();
  const rand = seeded(31);
  const scale = SIDE / BOX;
  const live = { next: 0 };
  const px = (v: number, shake: number): number => v * scale + (rand() - 0.5) * shake;
  return {
    texture,
    draw(t: number): Pt | null {
      const seen: { at: Pt | null } = { at: null };
      for (const walk = { m: marks[live.next] }; walk.m && t >= walk.m.when; ) {
        const { at, from } = walk.m;
        if (g) {
          g.lineCap = "round";
          g.strokeStyle = RED;
          for (const [wide, alpha, shake] of [
            [0.92, 0.5, 2],
            [0.66, 0.5, 6],
            [0.34, 0.45, 13],
          ] as const) {
            g.globalAlpha = alpha;
            g.lineWidth = WIDTH * scale * wide;
            g.beginPath();
            g.moveTo(px((from ?? at)[0], shake), px((from ?? at)[1], shake));
            g.lineTo(px(at[0], shake), px(at[1], shake));
            g.stroke();
          }
          g.globalAlpha = 1;
        }
        seen.at = from ? at : null;
        live.next += 1;
        walk.m = marks[live.next];
        if (!walk.m && g) tooth(g, 0, 0, SIDE, SIDE, 0.34);
        texture.needsUpdate = true;
      }
      return seen.at;
    },
  };
}

import * as THREE from "three";
import { asset } from "../core/asset";
import { INK, type Pt } from "./ink";
import { type Pen, pen, tooth } from "./pen";
import { GLASS, KNOBS, SKETCH, TV } from "./white-size";

export const CEILING = 101;
const WALLS = [31, 47, 59, 73, CEILING];
const sheetUrl = (seed: number): string => asset(`dream/wall-${seed}.avif`);
export const sheetUrls = (): string[] => WALLS.map(sheetUrl);
const sheets = new Map<number, THREE.Texture>();
export async function wallSheets(): Promise<void> {
  const loader = new THREE.TextureLoader();
  await Promise.all(
    WALLS.map(async (seed) => {
      const t = await loader.loadAsync(sheetUrl(seed));
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.premultiplyAlpha = true;
      sheets.set(seed, t);
    }),
  );
}
export function scribbled(seed: number): THREE.Texture {
  const t = sheets.get(seed);
  if (!t) throw new Error(`wall ${seed} is not loaded`);
  return t;
}
const SCALE = 480;

function rounded(x: number, y: number, w: number, h: number, r: number): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cy, from] of [
    [x + w - r, y + r, -90],
    [x + w - r, y + h - r, 0],
    [x + r, y + h - r, 90],
    [x + r, y + r, 180],
  ] as const)
    for (const k of [0, 30, 60, 90]) {
      const a = ((from + k) * Math.PI) / 180;
      out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  return [...out, ...out.slice(0, 1)];
}

type Inks = Readonly<Record<"red" | "cream" | "glass" | "wood" | "edge", string>>;
const COLOUR: Inks = {
  red: "#ef4444",
  cream: "#ffe9c4",
  glass: "#3b3550",
  wood: INK.brown,
  edge: "#a81f26",
};
const LEAD: Inks = {
  red: "#8a8a92",
  cream: "#c9c9cf",
  glass: "#5c5c64",
  wood: "#77777d",
  edge: "#4c4c53",
};

export function tvSketch(colour: boolean): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = SKETCH.w * SCALE;
  c.height = SKETCH.h * SCALE;
  const g = c.getContext("2d");
  const out = new THREE.CanvasTexture(c);
  out.colorSpace = THREE.SRGBColorSpace;
  out.premultiplyAlpha = true;
  out.anisotropy = 8;
  if (!g) return out;
  const p: Pen = pen(g, c.width / 2, c.height, SCALE, 77);
  const ink = colour ? COLOUR : LEAD;
  const thin = colour ? 0.03 : 0.011;
  const gap = colour ? 0.72 : 2.1;
  const top = -(TV.low + TV.high);
  const shade = (shape: Pt[], tone: string, angle: number, edge = ink.edge): void => {
    p.fill(shape, tone, thin, angle, gap);
    if (!colour) p.fill(shape, tone, thin * 0.8, angle - 1.3, gap * 1.6);
    p.line(shape, edge, thin * 0.8);
  };
  for (const d of [-1, 1]) {
    p.line(
      [
        [d * 0.62, -TV.low],
        [d * 0.72, -0.3],
        [d * 0.82, -0.03],
      ],
      ink.wood,
      colour ? 0.06 : 0.02,
    );
    p.line(
      [
        [0, top - 0.02],
        [d * 0.2, top - 0.22],
        [d * 0.4, top - 0.43],
      ],
      ink.red,
      colour ? 0.06 : 0.022,
    );
  }
  shade(rounded(-TV.wide / 2, top, TV.wide, TV.high, 0.13), ink.red, 0.5);
  shade(rounded(TV.split + 0.06, top + 0.11, 0.43, TV.high - 0.22, 0.05), ink.cream, -0.6);
  shade(
    rounded(GLASS.x - GLASS.w / 2, -GLASS.y - GLASS.h / 2, GLASS.w, GLASS.h, 0.1),
    ink.glass,
    0.9,
  );
  for (const y of KNOBS) shade(p.ring(0.635, -y, 0.12, 0.12, 18), ink.red, 0.2);
  tooth(g, 0, 0, c.width, c.height, colour ? 0.5 : 0.62);
  out.needsUpdate = true;
  return out;
}

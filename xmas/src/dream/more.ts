import * as THREE from "three";
import { INK } from "./ink";
import { type Pen, pen, tooth } from "./pen";
import { bubble, coral, shell, starfish, weed } from "./sea-bed";
import { jelly, octopus, whale } from "./sea-big";
import { balloon, kid, ship } from "./sea-guests";
import { crab, seahorse, turtle } from "./sea-small";

export const SEA = [
  "whale",
  "octopus",
  "jelly",
  "seahorse",
  "turtle",
  "crab",
  "coral",
  "weed",
  "starfish",
  "shell",
  "bubble",
  "kidA",
  "kidB",
  "kidC",
  "ship",
  "balloon",
] as const;
type More = (typeof SEA)[number];
const DRAW: Record<More, (p: Pen) => void> = {
  whale,
  octopus,
  jelly: jelly("#ff9dcb", "#e04f97"),
  seahorse,
  turtle,
  crab,
  coral,
  weed,
  starfish,
  shell,
  bubble,
  kidA: kid(INK.blue, INK.brown, false),
  kidB: kid(INK.pink, INK.yellow, true),
  kidC: kid(INK.green, INK.black, false),
  ship,
  balloon,
};
const CELL = 768;
const kept: { t: THREE.Texture | null } = { t: null };
export function moreTexture(): THREE.Texture {
  if (kept.t) return kept.t;
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  c.width = CELL * 4;
  c.height = CELL * 4;
  if (g)
    SEA.forEach((name, i) => {
      const one = document.createElement("canvas");
      const o = one.getContext("2d");
      one.width = CELL;
      one.height = CELL;
      if (!o) return;
      DRAW[name](pen(o, CELL / 2, CELL / 2, CELL * 0.45, 60 + i));
      tooth(o, 0, 0, CELL, CELL, 0.42);
      g.drawImage(one, (i % 4) * CELL, Math.floor(i / 4) * CELL);
    });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.premultiplyAlpha = true;
  kept.t = t;
  return t;
}

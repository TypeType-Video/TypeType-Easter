import * as THREE from "three";
import { type Random, seeded } from "../core/random";
import { indices } from "../core/range";
import { held } from "../core/rush";
import type { Work } from "../core/slices";
import { bursts, lattice, noise, ROWS, SIZE, vessels } from "./flesh-noise";

export type FleshTone = {
  base: [number, number, number];
  vessel: [number, number, number];
  pale: [number, number, number];
};

export const ESOPHAGUS_TONE: FleshTone = {
  base: [158, 84, 80],
  vessel: [88, 34, 62],
  pale: [196, 138, 128],
};
export const INTESTINE_TONE: FleshTone = {
  base: [150, 70, 60],
  vessel: [98, 30, 44],
  pale: [190, 112, 94],
};
export const HEART_TONE: FleshTone = {
  base: [120, 34, 40],
  vessel: [70, 16, 30],
  pale: [170, 80, 84],
};

const STAIN: [number, number, number] = [74, 22, 18];
const FRESH: [number, number, number] = [92, 10, 16];

export type FleshMaps = {
  readonly map: THREE.Texture;
  readonly normal: THREE.Texture;
  readonly rough: THREE.Texture;
};

export function* fleshMaps(
  random: Random,
  tone: FleshTone,
  renderer: THREE.WebGLRenderer,
): Work<FleshMaps> {
  const coarse = lattice(random, 8);
  const mid = lattice(random, 32);
  const fine = lattice(random, 128);
  const vessel = new Float32Array(SIZE * SIZE);
  yield* vessels(random, vessel);
  const own = seeded(Math.floor((coarse[0] ?? 0) * 4294967296));
  const bled = new Float32Array(SIZE * SIZE);
  bursts(own, vessel, bled);
  const stains = lattice(own, 12);
  const wetness = lattice(own, 6);
  const height = new Float32Array(SIZE * SIZE);
  const color = new Uint8ClampedArray(new ArrayBuffer(SIZE * SIZE * 4));
  const rough = new Uint8ClampedArray(new ArrayBuffer(SIZE * SIZE * 4));
  for (const y of indices(0, SIZE)) {
    if (y % ROWS === 0) yield;
    for (const x of indices(0, SIZE)) {
      const u = x / SIZE;
      const v = y / SIZE;
      const k = y * SIZE + x;
      const blotch = noise(coarse, 8, u, v);
      const pore = noise(fine, 128, u, v);
      const wrinkle = Math.sin((u * 46 + noise(mid, 32, u, v) * 3.2) * Math.PI) * 0.5 + 0.5;
      const vein = vessel[k] ?? 0;
      height[k] = blotch * 0.55 + noise(mid, 32, u, v) * 0.4 + wrinkle * 0.12 + vein * 0.12;
      const pale = Math.max(0, blotch - 0.55) * 1.6;
      const deep = Math.max(0, 0.42 - blotch) * 1.4;
      const stain =
        Math.min(1, Math.max(0, noise(stains, 12, u, v) + 0.25 * pore - 0.68) * 4) * 0.55;
      const fresh = bled[k] ?? 0;
      for (const c of indices(0, 3)) {
        const base = (tone.base[c] ?? 0) * (1 - 0.18 * deep) * (0.94 + 0.12 * pore);
        const lifted = base + ((tone.pale[c] ?? 0) - base) * pale * 0.6;
        const veined = lifted + ((tone.vessel[c] ?? 0) - lifted) * Math.min(0.6, vein * 0.9);
        const stained = veined + ((STAIN[c] ?? 0) - veined) * stain;
        color[k * 4 + c] = stained + ((FRESH[c] ?? 0) - stained) * fresh * 0.8;
      }
      color[k * 4 + 3] = 255;
      const wet = Math.min(
        1,
        Math.max(0.25, 0.3 + 0.9 * noise(wetness, 6, u, v) - 0.6 * stain + fresh),
      );
      rough[k * 4] = 255 * wet;
      rough[k * 4 + 1] = 255 * (0.34 + 0.16 * blotch + 0.08 * pore) * (1 - 0.3 * wet + 0.4 * stain);
      rough[k * 4 + 2] = 0;
      rough[k * 4 + 3] = 255;
    }
  }
  const normal = new Uint8ClampedArray(new ArrayBuffer(SIZE * SIZE * 4));
  for (const y of indices(0, SIZE)) {
    if (y % ROWS === 0) yield;
    for (const x of indices(0, SIZE)) {
      const h = (ix: number, iy: number): number =>
        height[(((iy % SIZE) + SIZE) % SIZE) * SIZE + (((ix % SIZE) + SIZE) % SIZE)] ?? 0;
      const dx = (h(x + 1, y) - h(x - 1, y)) * 3.2;
      const dy = (h(x, y + 1) - h(x, y - 1)) * 3.2;
      const length = Math.hypot(dx, dy, 1);
      const k = (y * SIZE + x) * 4;
      normal[k] = (-dx / length) * 127.5 + 127.5;
      normal[k + 1] = (dy / length) * 127.5 + 127.5;
      normal[k + 2] = (1 / length) * 127.5 + 127.5;
      normal[k + 3] = 255;
    }
  }
  const texture = (data: Uint8ClampedArray<ArrayBuffer>, srgb: boolean): THREE.CanvasTexture => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("2d context unavailable");
    context.putImageData(new ImageData(data, SIZE, SIZE), 0, 0);
    const out = new THREE.CanvasTexture(canvas);
    out.wrapS = out.wrapT = THREE.RepeatWrapping;
    out.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    out.anisotropy = 4;
    if (!held()) renderer.initTexture(out);
    return out;
  };
  return {
    map: texture(color, true),
    normal: texture(normal, false),
    rough: texture(rough, false),
  };
}

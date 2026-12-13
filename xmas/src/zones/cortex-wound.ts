import type * as THREE from "three";
import { smoothstep } from "../core/ease";

const SWELLS = 0.16;
const WIDE = 1.5;

type Torn = { readonly k: number; readonly low: number; readonly high: number };

export type Wound = {
  readonly height: (k: number, low: number, high: number) => void;
  heal(t: number): void;
};

export function createWound(
  geometry: THREE.BufferGeometry,
  heights: Float32Array,
  columns: number,
  cell: { readonly x: number; readonly z: number },
): Wound {
  const torn: Torn[] = [];
  const position = geometry.getAttribute("position");
  const state = { healed: 0 };
  const slope = (k: number, by: number, size: number): number =>
    ((heights[k + by] ?? heights[k] ?? 0) - (heights[k - by] ?? heights[k] ?? 0)) / (2 * size);
  return {
    height(k, low, high) {
      if (high - low > 1e-4) torn.push({ k, low, high });
    },
    heal(t) {
      if (t === state.healed) return;
      state.healed = t;
      const normal = geometry.getAttribute("normal");
      const swell = SWELLS * Math.sin(Math.PI * t);
      for (const { k, low, high } of torn) {
        const y = low + (high - low) * t + swell * smoothstep(0, WIDE, high - low);
        heights[k] = y;
        position.setY(k, y);
      }
      for (const { k } of torn) {
        const dx = slope(k, 1, cell.x);
        const dz = -slope(k, columns, cell.z);
        const n = Math.hypot(dx, 1, dz);
        normal.setXYZ(k, -dx / n, 1 / n, -dz / n);
      }
      position.needsUpdate = true;
      normal.needsUpdate = true;
    },
  };
}

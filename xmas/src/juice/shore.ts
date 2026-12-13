import * as THREE from "three";
import { clamp, mix } from "../core/ease";
import { indices } from "../core/range";
import type { Stomach } from "../zones/stomach";
import { ACROSS, ALONG, type Grid } from "./grid";

const PRESSED = 0.35;

export type Shore = {
  readonly map: { value: THREE.DataTexture };
  follow(dt: number): void;
};

function edge(stomach: Stomach, s: number, drop: number, side: number): number {
  const at = { a: 2.1, x: 0 };
  const rough = stomach.wall(s, side * at.a);
  if (rough <= Math.abs(drop)) return 0;
  at.a = Math.acos(clamp(drop / rough, -1, 1));
  for (const _ of indices(0, 3)) {
    const r = stomach.wall(s, side * at.a);
    at.a = mix(at.a, Math.acos(clamp(drop / r, -1, 1)), 0.6);
    at.x = r * Math.sin(at.a);
  }
  return at.x;
}

export function createShore(stomach: Stomach, grid: Grid, pool: THREE.Vector4): Shore {
  const data = new Float32Array(ALONG * 2 * 4);
  const map = new THREE.DataTexture(data, ALONG, 2, THREE.RGBAFormat, THREE.FloatType);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  const raw = { left: new Float32Array(ALONG), right: new Float32Array(ALONG) };
  const before = new Float32Array(ALONG);
  const live = { begun: false };
  const eased = (line: Float32Array, j: number): number =>
    0.5 * (line[j] ?? 0) +
    0.25 * (line[Math.max(0, j - 1)] ?? 0) +
    0.25 * (line[Math.min(ALONG - 1, j + 1)] ?? 0);
  return {
    map: { value: map },
    follow(dt) {
      for (const j of indices(0, ALONG)) {
        const z = grid.near - ((j + 0.5) / ALONG) * grid.long;
        const s = stomach.sOf(z);
        const drop = pool.z - stomach.centerY(z);
        raw.left[j] = edge(stomach, s, drop, -1);
        raw.right[j] = edge(stomach, s, drop, 1);
      }
      for (const j of indices(0, ALONG)) {
        const z = grid.near - ((j + 0.5) / ALONG) * grid.long;
        const s = stomach.sOf(z);
        const cx = stomach.centerX(z);
        const l = eased(raw.left, j);
        const r = eased(raw.right, j);
        const width = Math.max(0.1, l + r);
        grid.left[j] = cx - Math.max(0.05, l);
        grid.width[j] = width;
        const squeezed = live.begun ? Math.log((before[j] ?? width) / width) : 0;
        before[j] = width;
        if (dt > 0 && Math.abs(squeezed) > 1e-6)
          for (const k of indices(j * ACROSS, (j + 1) * ACROSS))
            grid.high[k] = (grid.high[k] ?? 0) + clamp(PRESSED * squeezed, -0.02, 0.02);
        data.set([cx - Math.max(0.05, l), width, l + r > 0.2 ? 1 : 0, s], j * 4);
        data.set([cx, stomach.centerY(z) - pool.z, stomach.wall(s, Math.PI), 0], (ALONG + j) * 4);
      }
      live.begun = true;
      map.needsUpdate = true;
    },
  };
}

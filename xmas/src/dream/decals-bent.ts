import * as THREE from "three";
import { indices } from "../core/range";
import { CELLS } from "./brush";
import type { Decal } from "./decals";

const GRID = 12;
const ROW = GRID + 1;
export const POINTS = ROW * ROW;

export type Bend = (across: number, high: number) => { at: THREE.Vector3; normal: THREE.Vector3 };

export function bentGeometry(list: readonly Decal[], bends: readonly Bend[]): THREE.BufferGeometry {
  const at: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const info: number[] = [];
  const index: number[] = [];
  list.forEach((d, i) => {
    const first = i * POINTS;
    const c = Math.cos(d.turn ?? 0);
    const k = Math.sin(d.turn ?? 0);
    for (const row of indices(0, ROW))
      for (const col of indices(0, ROW)) {
        const u = col / GRID;
        const v = row / GRID;
        const x = (u - 0.5) * d.size;
        const y = (v - 0.5) * d.size;
        const p = bends[i]?.(x * c - y * k, x * k + y * c);
        if (!p) continue;
        at.push(...p.at.toArray());
        normal.push(...p.normal.toArray());
        uv.push(u, v);
        info.push(CELLS.indexOf(d.cell), (i * 0.618) % 1, d.paper ? 1 : 0, 0);
        if (row === GRID || col === GRID) continue;
        const a = first + row * ROW + col;
        index.push(a, a + 1, a + ROW, a + 1, a + ROW + 1, a + ROW);
      }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("aInfo", new THREE.Float32BufferAttribute(info, 4));
  geo.setIndex(index);
  return geo;
}

import * as THREE from "three";
import { indices } from "../core/range";
import { ramp } from "./glsl";
import { PLUG, POOL } from "./pool-size";
import { V } from "./vec";

export const DROP = 24;
const BEND = 9;
export const LEN = DROP + (Math.PI / 2) * BEND;
export const N = 96;
export const R = PLUG.r + 0.12;
export const nearest = (yaw: number, to: number): number =>
  to + Math.round((yaw - to) / (2 * Math.PI)) * 2 * Math.PI;
export function pipe(u: number): { at: THREE.Vector3; ahead: THREE.Vector3; up: THREE.Vector3 } {
  const f = Math.max(0, Math.min(1, (u - DROP) / (LEN - DROP))) * (Math.PI / 2);
  const y = POOL.y - Math.min(u, DROP);
  return {
    at: V(0, y - BEND * Math.sin(f), PLUG.z - BEND + BEND * Math.cos(f)),
    ahead: V(0, -Math.cos(f), -Math.sin(f)),
    up: V(0, Math.sin(f), -Math.cos(f)),
  };
}
export function pipeMesh(mat: THREE.Material): THREE.Mesh {
  const A = 72;
  const S = 150;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const q = V(0, 0, 0);
  for (const i of indices(0, S + 1)) {
    const u = (i / S) * LEN;
    const p = pipe(u);
    const k = ramp(DROP - 4, LEN, u);
    const a = PLUG.r + (2.2 - PLUG.r) * k;
    const b = PLUG.r + (1.8 - PLUG.r) * k;
    const n = 2 + 7 * k * k;
    for (const j of indices(0, A + 1)) {
      const t = (j / A) * Math.PI * 2 - Math.PI / 2;
      const c = Math.cos(t);
      const s = Math.sin(t);
      const r = (Math.abs(c / a) ** n + Math.abs(s / b) ** n) ** (-1 / n);
      q.copy(p.at).addScaledVector(p.up, s * r);
      q.x += c * r;
      pos.push(q.x, q.y, q.z);
      nor.push(-c, -s * p.up.y, -s * p.up.z);
      uv.push(u, t);
      if (i && j) {
        const e = i * (A + 1) + j;
        const f = e - A - 1;
        idx.push(f - 1, e, f, f - 1, e - 1, e);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  return m;
}

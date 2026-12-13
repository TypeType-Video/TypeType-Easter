import * as THREE from "three";
import { indices, rangeTo } from "../core/range";
import type { Vessel } from "./vessel";

const RING = 0.05;
const SEGMENTS = 40;
const MARGIN = 0.03;
const SCAN = 0.01;

export type Bed = {
  readonly geometry: THREE.BufferGeometry;
  levelAt(z: number): number | null;
  across(x: number, z: number): { s: number; width: number };
};

function wallBelow(vessel: Vessel, z: number, dx: number): number {
  const state = { r: vessel.radius(z), a: Math.PI };
  for (const _ of indices(0, 3)) {
    state.a = Math.PI - Math.asin(Math.max(-0.95, Math.min(0.95, dx / state.r)));
    state.r = vessel.wall(z, state.a);
  }
  return vessel.centerY(z) + state.r * Math.cos(state.a);
}

export function layBed(vessel: Vessel, depthAt: (z: number) => number): Bed {
  const length = vessel.start - vessel.end;
  const rows = Math.ceil(length / RING);
  const levels = new Float32Array(rows + 1);
  const lefts = new Float32Array(rows + 1);
  const widths = new Float32Array(rows + 1);
  const depths = new Float32Array(rows + 1);
  const positions: number[] = [];
  const normals: number[] = [];
  const stream: number[] = [];
  const under: number[] = [];
  const index: number[] = [];
  for (const k of indices(0, rows + 1)) {
    const z = vessel.start - (k / rows) * length;
    const reach = 0.3 * vessel.radius(z);
    const live = { low: 0, bottom: Infinity };
    for (const dx of rangeTo(-reach, reach, SCAN)) {
      const y = wallBelow(vessel, z, dx);
      if (y < live.bottom) {
        live.bottom = y;
        live.low = dx;
      }
    }
    const depth = depthAt(z);
    const level = live.bottom + depth;
    const held = { right: live.low, left: live.low };
    while (held.right < live.low + vessel.radius(z) && wallBelow(vessel, z, held.right) < level)
      held.right += SCAN;
    while (held.left > live.low - vessel.radius(z) && wallBelow(vessel, z, held.left) < level)
      held.left -= SCAN;
    const from = held.left - MARGIN;
    const width = held.right - held.left + 2 * MARGIN;
    levels[k] = level;
    lefts[k] = from;
    widths[k] = width;
    depths[k] = depth;
    const cx = vessel.centerX(z);
    for (const i of indices(0, SEGMENTS + 1)) {
      const s = i / SEGMENTS;
      const dx = from + s * width;
      positions.push(cx + dx, level, z);
      normals.push(0, 1, 0);
      stream.push(s, k / rows, width / 2, z);
      under.push(wallBelow(vessel, z, dx));
      if (k > 0 && i < SEGMENTS) {
        const a = (k - 1) * (SEGMENTS + 1) + i;
        const b = a + SEGMENTS + 1;
        index.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("aStream", new THREE.Float32BufferAttribute(stream, 4));
  geometry.setAttribute("aFloor", new THREE.Float32BufferAttribute(under, 1));
  geometry.setIndex(index);
  const row = (z: number): { k: number; t: number } => {
    const f = Math.min(rows, Math.max(0, ((vessel.start - z) / length) * rows));
    const k = Math.min(rows - 1, Math.floor(f));
    return { k, t: f - k };
  };
  const lerp = (values: Float32Array, z: number): number => {
    const { k, t } = row(z);
    return (values[k] ?? 0) + ((values[k + 1] ?? 0) - (values[k] ?? 0)) * t;
  };
  return {
    geometry,
    levelAt(z) {
      if (z > vessel.start || z < vessel.end || lerp(depths, z) < 0.005) return null;
      return lerp(levels, z);
    },
    across(x, z) {
      const width = lerp(widths, z);
      return { s: (x - vessel.centerX(z) - lerp(lefts, z)) / width, width };
    },
  };
}

import * as THREE from "three";
import { mix, smoothstep } from "../core/ease";
import type { Random } from "../core/random";
import { indices } from "../core/range";
import { breathe, inSlices } from "../core/slices";
import { type Surface, surfaceOf } from "../surface";
import { cortexGround } from "./cortex-ground";
import { createCortexLamp } from "./cortex-lamp";
import { type Bollard, createCortexVessels } from "./cortex-vessels";
import { createWound } from "./cortex-wound";
import { fleshMaterial, wearMaps } from "./flesh";
import { type FleshTone, fleshMaps } from "./flesh-maps";
import type { Vessel } from "./vessel";

const CORTEX_TONE: FleshTone = {
  base: [178, 128, 124],
  vessel: [138, 40, 50],
  pale: [214, 176, 168],
};
const SHORTEST = 24;
const SPREAD = 4;
const HALF = 40;
export const WALK_HALF = 32;
const EDGE_CLEAR = 4;
const SIDES = 266;
const ROW = 0.3;
const BACK = 12;
const TAIL = 8;
const TILE = 4;
const LAMP_PAST = 9;

export type Cortex = {
  readonly group: THREE.Group;
  readonly lights: readonly THREE.Light[];
  readonly surface: Surface;
  readonly start: number;
  readonly end: number;
  readonly minX: number;
  readonly maxX: number;
  readonly bollards: readonly Bollard[];
  readonly mouth: THREE.Vector3;
  floorY(x: number, z: number): number;
  update(time: number, on: number, near: number): void;
  heal(k: number): void;
};

export type CortexPlan = {
  readonly x: number;
  readonly y: number;
  readonly start: number;
  readonly length: number;
};

export function planCortex(random: Random, x: number, y: number, start: number): CortexPlan {
  return { x, y, start, length: SHORTEST + random() * SPREAD };
}

export async function createCortex(
  random: Random,
  plan: CortexPlan,
  artery: Vessel,
  renderer: THREE.WebGLRenderer,
): Promise<Cortex> {
  const ground = cortexGround(random, plan.x, plan.y, plan.start, plan.length);
  const minX = plan.x - HALF;
  const maxX = plan.x + HALF;
  const top = plan.start + BACK;
  const rows = Math.ceil((BACK + plan.length + TAIL) / ROW) + 1;
  const heights = new Float32Array(rows * (SIDES + 1));
  const positions = new Float32Array(heights.length * 3);
  const uvs = new Float32Array(heights.length * 2);
  const index: number[] = [];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const cell = { x: (maxX - minX) / SIDES, z: ROW };
  const wound = createWound(geometry, heights, SIDES + 1, cell);
  for (const r of indices(0, rows)) {
    const z = top - r * ROW;
    const behind = z > plan.start - 0.3;
    const ax = artery.centerX(z);
    const reach = artery.radius(z);
    const deep = smoothstep(plan.start + 0.6, plan.start + 2, z);
    for (const s of indices(0, SIDES + 1)) {
      const x = minX + (s / SIDES) * (maxX - minX);
      const whole = ground.height(x, z);
      const state = { h: whole };
      if (behind)
        state.h = Math.min(
          state.h,
          artery.floorY(z) -
            mix(0.04, 0.45, deep) +
            0.8 * Math.max(0, Math.abs(x - ax) - mix(reach * 0.8, reach + 0.4, deep)),
        );
      const k = r * (SIDES + 1) + s;
      heights[k] = state.h;
      wound.height(k, state.h, whole);
      positions.set([x, state.h, z], k * 3);
      uvs.set([x / TILE, z / TILE], k * 2);
      if (r > 0 && s < SIDES) {
        const a = (r - 1) * (SIDES + 1) + s;
        const b = a + SIDES + 1;
        index.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  await breathe();
  geometry.computeVertexNormals();
  await breathe();

  const floorY = (x: number, z: number): number => {
    const fr = Math.min(rows - 1.001, Math.max(0, (top - z) / ROW));
    const fs = Math.min(SIDES - 0.001, Math.max(0, ((x - minX) / (maxX - minX)) * SIDES));
    const r = Math.floor(fr);
    const s = Math.floor(fs);
    const u = fs - s;
    const v = fr - r;
    const at = (rr: number, ss: number): number => heights[rr * (SIDES + 1) + ss] ?? 0;
    const near = at(r, s) + (at(r, s + 1) - at(r, s)) * u;
    const far = at(r + 1, s) + (at(r + 1, s + 1) - at(r + 1, s)) * u;
    return near + (far - near) * v;
  };

  const material = fleshMaterial({
    vertexHead: "",
    vertexBody: "",
    normalBody: "",
    fragmentHead: "",
    fragmentBody: "",
    uniforms: {},
    triplanar: TILE,
  });
  wearMaps(material, await inSlices(fleshMaps(random, CORTEX_TONE, renderer)));
  const surfaceMesh = new THREE.Mesh(geometry, material);
  surfaceMesh.frustumCulled = false;
  const mouth = new THREE.Vector3(plan.x, plan.y, plan.start);
  const vessels = createCortexVessels(
    random,
    floorY,
    { minX, maxX, near: plan.start - 6, far: ground.end + 6 },
    (x, z) =>
      (z < plan.start - 20 || Math.abs(x - plan.x) > 10) &&
      Math.abs(x - plan.x) < WALK_HALF - EDGE_CLEAR,
  );
  const group = new THREE.Group();
  group.add(surfaceMesh, vessels.group);
  group.visible = false;
  const fill = new THREE.HemisphereLight(0xb88088, 0x2a0c12, 0);
  const lamp = createCortexLamp(plan.x, floorY(plan.x, ground.end), ground.end - LAMP_PAST);
  group.add(lamp.group);
  return {
    group,
    lights: [fill, lamp.light],
    surface: {
      ...surfaceOf(geometry, SIDES, top, ROW, top - 0.2, ground.end - TAIL + 0.2),
      open: true,
      rigid: true,
    },
    start: plan.start,
    end: ground.end,
    minX,
    maxX,
    bollards: vessels.bollards,
    mouth,
    floorY,
    heal(k) {
      wound.heal(smoothstep(0.1, 1, k));
      artery.shut(smoothstep(0, 0.9, k));
    },
    update(time, on, near) {
      vessels.update(time);
      fill.intensity = 5 * on;
      lamp.update(time, on, near);
    },
  };
}

import * as THREE from "three";
import { mix, settle, smoothstep } from "../core/ease";
import type { Random } from "../core/random";
import { indices, rangeTo } from "../core/range";
import { type Surface, surfaceOf } from "../surface";
import { tubeGeometry } from "./tube-geometry";
import { vesselMaterial } from "./vessel-material";

const SIDES = 40;
const RING = 0.1;
const NUCLEUS_EVERY = 6;
const NUCLEUS_LENGTH = 1.3;
const NUCLEUS_WIDTH = 0.6;
const NUCLEUS_RISE = 0.14;
const NUCLEUS_TINT = new THREE.Color(0.78, 0.7, 0.84);
const WHITE = new THREE.Color(1, 1, 1);
const CELL_WIDTH = 1.1;
const JOINS = 0.9;
const TUCK = 0.012;
const TUCKED = 0.12;
const BRIM = 0.22;
const TRUMPET = 1.1;

export type Mouth = {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly r: number;
  readonly color: number;
  readonly day?: number;
  readonly glow?: number;
  readonly rim?: number;
  wall?(z: number, a: number): number;
};

export type Vessel = {
  readonly mesh: THREE.Mesh;
  readonly surface: Surface;
  readonly start: number;
  readonly end: number;
  progress(z: number): number;
  centerX(z: number): number;
  centerY(z: number): number;
  radius(z: number): number;
  floorY(z: number): number;
  wall(z: number, a: number): number;
  readonly closed: number;
  shut(k: number): void;
};

export function createVessel(random: Random, from: Mouth, to: Mouth, flare = 0): Vessel {
  const start = from.z;
  const end = to.z;
  const progress = (z: number): number => Math.min(1, Math.max(0, (start - z) / (start - end)));
  const centerX = (z: number): number => from.x + (to.x - from.x) * settle(progress(z));
  const centerY = (z: number): number => from.y + (to.y - from.y) * settle(progress(z));
  const radius = (z: number): number => from.r + (to.r - from.r) * settle(progress(z));
  const nuclei: { z: number; a: number }[] = [];
  for (const at = { z: start - 3 }; at.z > end + 3; at.z -= NUCLEUS_EVERY * (0.6 + random() * 0.8))
    nuclei.push({ z: at.z, a: Math.PI + (random() < 0.5 ? -1 : 1) * (1 + random() * 2.1) });
  const bulge = (z: number, a: number, r: number): number => {
    const live = { rise: 0 };
    for (const n of nuclei) {
      const dz = (z - n.z) / NUCLEUS_LENGTH;
      if (Math.abs(dz) > 3) continue;
      const da = (Math.atan2(Math.sin(a - n.a), Math.cos(a - n.a)) * r) / NUCLEUS_WIDTH;
      live.rise += Math.exp(-dz * dz - da * da);
    }
    return Math.min(NUCLEUS_RISE, 0.3 * r) * live.rise;
  };
  const own = (z: number, a: number): number =>
    radius(z) * (1 + 0.04 * Math.sin(a * 3 + z * 0.8) + 0.025 * Math.sin(a * 7 - z * 1.9)) -
    bulge(z, a, radius(z));
  const tuck = (past: number): number => TUCK * smoothstep(-TUCKED, 0, past);
  const wall = (z: number, a: number): number => {
    const opens =
      flare * smoothstep(end + TRUMPET, end, z) ** 2 * smoothstep(-0.9, -0.1, Math.cos(a));
    const ahead = from.wall?.(Math.min(z, start), a) ?? own(z, a);
    const beyond = to.wall?.(Math.max(z, end), a) ?? own(z, a);
    const left = mix(ahead, own(z, a), smoothstep(start, start - JOINS, z));
    const joined = mix(beyond, left, smoothstep(end, end + JOINS, z));
    const brim = from.rim === undefined ? 0 : smoothstep(start - BRIM, start + 0.1, z);
    return (
      mix(joined, from.rim ?? joined, brim) +
      opens +
      (from.wall ? tuck(z - start) : 0) +
      (to.wall ? tuck(end - z) : 0)
    );
  };
  const near = new THREE.Color(from.color);
  const far = new THREE.Color(to.color);
  const tint = new THREE.Color();
  const shade = new THREE.Color();
  const positions: number[] = [];
  const colors: number[] = [];
  const walls: number[] = [];
  const state = { rings: 0 };
  for (const z of rangeTo(start + 0.1, end - 0.1, -RING)) {
    const cx = centerX(z);
    const cy = centerY(z);
    const t = progress(z);
    for (const i of indices(0, SIDES + 1)) {
      const a = (i / SIDES) * Math.PI * 2;
      const swell = bulge(z, a, radius(z));
      const r = wall(z, a);
      positions.push(cx + r * Math.sin(a), cy + r * Math.cos(a), z);
      const mottle = 0.9 + 0.1 * Math.sin(a * 11 + z * 5.3) * Math.sin(z * 2.7 - a * 4);
      tint
        .copy(near)
        .lerp(far, settle(t))
        .multiplyScalar(mottle)
        .multiply(shade.copy(WHITE).lerp(NUCLEUS_TINT, Math.min(1, swell / (0.5 * NUCLEUS_RISE))));
      colors.push(tint.r, tint.g, tint.b);
      walls.push(a * radius(z), z, a);
    }
    state.rings += 1;
  }
  const geometry = tubeGeometry(state.rings, SIDES, {
    position: [positions, 3],
    color: [colors, 3],
    aWall: [walls, 3],
  });
  const around = Math.max(1, Math.round((2 * Math.PI * Math.min(from.r, to.r)) / CELL_WIDTH));
  const uShut = { value: 0 };
  const material = vesselMaterial(around, {
    uSpan: { value: new THREE.Vector2(start, end) },
    uDay: { value: new THREE.Vector2(from.day ?? 0, to.day ?? 0) },
    uGlow: { value: from.glow ?? 0 },
    uShut,
    uCore: { value: new THREE.Vector4(from.x, from.y, to.x, to.y) },
    uPlain: { value: [near, far] },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  return {
    mesh,
    surface: { ...surfaceOf(geometry, SIDES, start + 0.1, RING, start, end), rigid: true },
    start,
    end,
    progress,
    centerX,
    centerY,
    radius,
    floorY: (z) => centerY(z) - radius(z),
    wall,
    get closed() {
      return uShut.value;
    },
    shut(k) {
      uShut.value = k;
      material.visible = k < 1;
    },
  };
}

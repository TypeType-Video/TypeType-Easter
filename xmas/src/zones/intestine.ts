import * as THREE from "three";
import { smoothstep } from "../core/ease";
import type { Random } from "../core/random";
import { indices, rangeTo } from "../core/range";
import { type Surface, surfaceOf } from "../surface";
import type { FleshShader } from "./flesh";
import {
  FLARE,
  INTESTINE_RADIUS,
  type IntestineUniforms,
  intestineShader,
  MOUTH,
} from "./intestine-shader";
import { intestineWall } from "./intestine-wall";
import { tubeGeometry } from "./tube-geometry";

const SHORTEST = 2.7;
const SPREAD = 1;
const SIDES = 64;
const RING = 0.025;
const WAVE_SPEED = 0.62;
const WAVE_EVERY = 45;
const FIRST_WAVE = 8;
const REFLUX_TIME = 3.2;

export type Intestine = {
  readonly mesh: THREE.Mesh;
  readonly surface: Surface;
  readonly start: number;
  readonly end: number;
  readonly length: number;
  readonly uniforms: IntestineUniforms;
  centerX(z: number): number;
  centerY(z: number): number;
  open(z: number): number;
  radiusAt(z: number, a: number): number;
  floorY(z: number): number;
  ceilingY(z: number): number;
  startReflux(z: number): void;
  update(time: number, player: number): { carry: number | null; reflux: number };
};

export function createIntestine(
  random: Random,
  material: (shader: FleshShader) => THREE.Material,
  start: number,
  origin: THREE.Vector2,
): Intestine {
  const bend = new THREE.Vector4(
    0.45 + random() * 0.25,
    random() * Math.PI * 2,
    random() * Math.PI * 2,
    0,
  );
  const uniforms: IntestineUniforms = {
    uTime: { value: 0 },
    uIStart: { value: start },
    uOrigin: { value: origin },
    uBend: { value: bend },
    uIWave: { value: 1000 },
    uReflux: { value: -1 },
    uRefluxZ: { value: start - 1000 },
    uPlayer: { value: 1000 },
    uIEnd: { value: start },
  };
  const centerX = (z: number): number => {
    const d = start - z;
    return (
      origin.x +
      (bend.x * Math.sin(d * 0.5 + bend.y) - bend.x * Math.sin(bend.y)) * smoothstep(0, 2.5, d)
    );
  };
  const centerY = (z: number): number => {
    const d = start - z;
    return (
      origin.y +
      (-0.05 * d + 0.18 * Math.sin(d * 0.37 + bend.z) - 0.18 * Math.sin(bend.z)) *
        smoothstep(0, 2.5, d)
    );
  };
  const { standing, laid, plica, open } = intestineWall(start, uniforms);

  const positions: number[] = [];
  const uvs: number[] = [];
  const angles: number[] = [];
  const bumps: number[] = [];
  const length = SHORTEST + random() * SPREAD;
  const end = start - length;
  uniforms.uIEnd.value = end;
  const state = { rings: 0, refluxAt: -1 };
  for (const z of rangeTo(start + 0.1, end - 0.02, -RING)) {
    const cx = centerX(z);
    const cy = centerY(z);
    for (const i of indices(0, SIDES + 1)) {
      const a = (Math.PI * 2 * i) / SIDES;
      const bump = i === SIDES ? (bumps[bumps.length - SIDES] ?? 0) : (random() - 0.5) * 0.008;
      const r =
        INTESTINE_RADIUS - standing(z, a) + bump + FLARE * (1 - smoothstep(0, MOUTH, start - z));
      positions.push(cx + r * Math.sin(a), cy + r * Math.cos(a), z);
      uvs.push((i / SIDES) * 3, -z * 1.1);
      angles.push(a);
      bumps.push(bump);
    }
    state.rings += 1;
  }
  const geometry = tubeGeometry(state.rings, SIDES, {
    position: [positions, 3],
    uv: [uvs, 2],
    aAngle: [angles, 1],
    aBump: [bumps, 1],
  });

  const shader = intestineShader(uniforms);
  const mesh = new THREE.Mesh(geometry, material(shader));
  mesh.frustumCulled = false;

  const base = surfaceOf(geometry, SIDES, start + 0.1, RING, start - 0.2, end - 0.3);
  const surface: Surface = {
    ...base,
    at(u, v, p, n) {
      base.at(u, v, p, n);
      const cx = centerX(p.z);
      const cy = centerY(p.z);
      const r = Math.hypot(p.x - cx, p.y - cy);
      const k =
        (open(p.z) * (r + standing(p.z, Math.atan2(p.x - cx, p.y - cy)) * laid(p.z))) /
        Math.max(r, 1e-6);
      p.set(cx + (p.x - cx) * k, cy + (p.y - cy) * k, p.z);
    },
  };

  return {
    mesh,
    surface,
    start,
    end,
    length,
    uniforms,
    centerX,
    centerY,
    open,
    radiusAt: (z, a) => (INTESTINE_RADIUS - plica(z, a)) * open(z),
    floorY: (z) => centerY(z) - (INTESTINE_RADIUS - plica(z, Math.PI)) * open(z),
    ceilingY: (z) => centerY(z) + (INTESTINE_RADIUS - plica(z, 0)) * open(z),
    startReflux(z) {
      if (state.refluxAt >= 0) return;
      state.refluxAt = uniforms.uTime.value;
      uniforms.uRefluxZ.value = z;
    },
    update(time, player) {
      uniforms.uTime.value = time;
      uniforms.uPlayer.value = player;
      const since = time - FIRST_WAVE;
      const travel = (length + 3) / WAVE_SPEED;
      const into = since < 0 ? -1 : since % WAVE_EVERY;
      const front = into >= 0 && into <= travel ? start + 1 - into * WAVE_SPEED : 1000;
      uniforms.uIWave.value = front;
      const reflux = state.refluxAt >= 0 ? (time - state.refluxAt) / REFLUX_TIME : -1;
      uniforms.uReflux.value = reflux >= 0 && reflux <= 1.3 ? reflux : -1;
      const reach = front - 1.15;
      return {
        carry: front < 999 && player > reach ? reach : null,
        reflux: uniforms.uReflux.value,
      };
    },
  };
}

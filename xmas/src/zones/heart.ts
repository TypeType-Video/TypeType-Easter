import * as THREE from "three";
import { smoothstep } from "../core/ease";
import type { Random } from "../core/random";
import { indices, rangeTo } from "../core/range";
import { type Surface, surfaceOf } from "../surface";
import type { FleshShader } from "./flesh";
import { heartShader, VALVE_D } from "./heart-shader";
import { tubeGeometry } from "./tube-geometry";

const BEAT = 0.8;
const LENGTH = 10;
const SIDES = 72;
const RING = 0.04;

export type Beat = {
  atrium: number;
  ventricle: number;
  mitral: number;
  aortic: number;
  inflow: number;
  outflow: number;
  first: boolean;
  second: boolean;
};

function beatAt(t: number): Beat {
  const p = ((t % BEAT) + BEAT) % BEAT;
  const atrium = p < 0.1 ? Math.sin((Math.PI * p) / 0.1) : 0;
  const ventricle = smoothstep(0.1, 0.22, p) * (1 - smoothstep(0.32, 0.5, p));
  const diastole = smoothstep(0.45, 0.56, p) * (1 - 0.45 * smoothstep(0.6, 0.7, p));
  const mitral =
    p < 0.1 ? 0.55 + 0.45 * atrium : p < 0.45 ? 0.55 * (1 - smoothstep(0.1, 0.13, p)) : diastole;
  const aortic = smoothstep(0.15, 0.18, p) * (1 - smoothstep(0.35, 0.37, p));
  return {
    atrium,
    ventricle,
    mitral,
    aortic,
    inflow: (p > 0.45 && p < 0.68 ? Math.sin((Math.PI * (p - 0.45)) / 0.23) : 0) + 0.6 * atrium,
    outflow: aortic * Math.sin(Math.PI * smoothstep(0.15, 0.37, p)),
    first: p >= 0.1 && p < 0.12,
    second: p >= 0.35 && p < 0.37,
  };
}

export type Heart = {
  readonly mesh: THREE.Mesh;
  readonly surface: Surface;
  readonly start: number;
  readonly end: number;
  readonly valveZ: number;
  centerX(z: number): number;
  centerY(z: number): number;
  radius(z: number): number;
  floorY(z: number): number;
  update(time: number): Beat;
};

export function createHeart(
  random: Random,
  material: (shader: FleshShader) => THREE.Material,
  origin: THREE.Vector3,
): Heart {
  const start = origin.z;
  const end = start - LENGTH;
  const uniforms = {
    uHStart: { value: start },
    uVent: { value: 0 },
    uAtr: { value: 0 },
    uHOrigin: { value: new THREE.Vector2(origin.x, origin.y) },
  };
  const base = (d: number): number => {
    const atrium = 0.9 + 0.1 * smoothstep(0, 0.8, d);
    const annulus = 1 - 0.24 * Math.exp(-(((d - VALVE_D) / 0.25) ** 2));
    const ventricle = 1 + 0.27 * Math.exp(-(((d - 4.3) / 1.2) ** 2));
    const outlet = 1 - 0.45 * smoothstep(5.8, 7.2, d);
    return atrium * annulus * ventricle * outlet;
  };
  const squeeze = (d: number): number => {
    const v = smoothstep(VALVE_D + 0.1, 3.4, d) * (1 - smoothstep(6.6, 7.2, d));
    const a = smoothstep(0, 0.9, d) * (1 - smoothstep(2.2, 2.7, d));
    return 1 - 0.3 * uniforms.uVent.value * v - 0.1 * uniforms.uAtr.value * a;
  };

  const positions: number[] = [];
  const angles: number[] = [];
  const uvs: number[] = [];
  const state = { rings: 0 };
  for (const z of rangeTo(start + RING, end - RING, -RING)) {
    for (const i of indices(0, SIDES + 1)) {
      const a = (Math.PI * 2 * i) / SIDES;
      const r = base(start - z) + (random() - 0.5) * 0.01;
      positions.push(origin.x + r * Math.sin(a), origin.y + r * Math.cos(a), z);
      angles.push(a);
      uvs.push((i / SIDES) * 4, -z * 0.45);
    }
    state.rings += 1;
  }
  const geometry = tubeGeometry(state.rings, SIDES, {
    position: [positions, 3],
    uv: [uvs, 2],
    aAngle: [angles, 1],
  });

  const shader = heartShader(uniforms, LENGTH);
  const mesh = new THREE.Mesh(geometry, material(shader));
  mesh.frustumCulled = false;
  mesh.visible = false;
  const shell = surfaceOf(geometry, SIDES, start + RING, RING, start - 0.2, end);
  const surface: Surface = {
    ...shell,
    at(u, v, p, n) {
      shell.at(u, v, p, n);
      const k = squeeze(start - p.z);
      p.set(origin.x + (p.x - origin.x) * k, origin.y + (p.y - origin.y) * k, p.z);
    },
  };
  const radius = (z: number): number => base(start - z) * squeeze(start - z);
  return {
    mesh,
    surface,
    start,
    end,
    valveZ: start - VALVE_D,
    centerX: () => origin.x,
    centerY: () => origin.y,
    radius,
    floorY: (z) => origin.y - radius(z),
    update(time) {
      const beat = beatAt(time);
      uniforms.uVent.value = beat.ventricle;
      uniforms.uAtr.value = beat.atrium;
      return beat;
    },
  };
}

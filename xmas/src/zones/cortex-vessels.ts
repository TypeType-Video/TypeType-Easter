import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Random } from "../core/random";
import { indices } from "../core/range";
import { wrapLighting } from "./flesh";

const COUNT = 8;
const STEP = 1.6;
const SUNK = 0.45;
const SIDES = 14;

export type Bollard = {
  readonly x: number;
  readonly z: number;
  readonly r: number;
  readonly top: number;
};

export type CortexVessels = {
  readonly group: THREE.Group;
  readonly bollards: readonly Bollard[];
  update(time: number): void;
};

export type Keep = (x: number, z: number) => boolean;

export function createCortexVessels(
  random: Random,
  height: (x: number, z: number) => number,
  area: { minX: number; maxX: number; near: number; far: number },
  keep: Keep,
): CortexVessels {
  const arteries: THREE.BufferGeometry[] = [];
  const veins: THREE.BufferGeometry[] = [];
  const bollards: Bollard[] = [];
  const taken: THREE.Vector2[] = [];
  const laid = { made: 0 };
  for (const _ of indices(0, 200)) {
    if (laid.made >= COUNT) break;
    const artery = laid.made % 3 !== 2;
    const r = artery ? 0.6 + random() * 0.3 : 0.9 + random() * 0.4;
    const walk = {
      x: area.minX + 6 + random() * (area.maxX - area.minX - 12),
      z: area.near - random() * (area.near - area.far),
      heading: random() * Math.PI * 2,
    };
    const steps = 6 + Math.floor(random() * 5);
    const track: THREE.Vector2[] = [];
    for (const _ of indices(0, steps)) {
      track.push(new THREE.Vector2(walk.x, walk.z));
      walk.heading += (random() - 0.5) * 0.3;
      walk.x += Math.sin(walk.heading) * STEP;
      walk.z += Math.cos(walk.heading) * STEP;
    }
    const span = Math.max(...track.map((p) => p.x)) - Math.min(...track.map((p) => p.x));
    const apart = track.every((p) => taken.every((q) => p.distanceTo(q) > 8));
    if (
      !apart ||
      span > (area.maxX - area.minX) / 3 ||
      !track.every(
        (p) =>
          keep(p.x, p.y) &&
          p.x > area.minX + 2 &&
          p.x < area.maxX - 2 &&
          p.y < area.near &&
          p.y > area.far,
      )
    )
      continue;
    taken.push(...track);
    const exposed = (t: number): number => Math.min(1, Math.min(t, 1 - t) / 0.12);
    const points = track.map((p, k) => {
      const t = k / (steps - 1);
      const ground = Math.max(
        height(p.x, p.y),
        height(p.x + r, p.y),
        height(p.x - r, p.y),
        height(p.x, p.y + r),
        height(p.x, p.y - r),
      );
      return new THREE.Vector3(p.x, ground + r * (1 - SUNK) - r * 1.6 * (1 - exposed(t)), p.y);
    });
    const curve = new THREE.CatmullRomCurve3(points);
    const segments = steps * 4;
    const tube = new THREE.TubeGeometry(curve, segments, r, SIDES, false);
    tube.deleteAttribute("uv");
    (artery ? arteries : veins).push(tube);
    for (const k of indices(0, steps * 2 + 1)) {
      const t = k / (steps * 2);
      const at = curve.getPointAt(t);
      const top = at.y + r - height(at.x, at.z);
      if (top > 0.4) bollards.push({ x: at.x, z: at.z, r, top: at.y + r });
    }
    laid.made += 1;
  }
  const time = { value: 0 };
  const material = (color: number, beat: number): THREE.MeshPhysicalMaterial => {
    const m = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.38,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      sheen: 0.3,
      sheenColor: new THREE.Color(0xc06060),
    });
    m.customProgramCacheKey = () => `pial${beat}`;
    m.onBeforeCompile = (shader) => {
      wrapLighting(shader);
      shader.uniforms.uTime = time;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;")
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>\ntransformed += objectNormal * ${beat.toFixed(3)} * pow(max(0.0, sin(uTime * 7.4 - (position.x + position.z) * 0.6)), 3.0);`,
        );
    };
    return m;
  };
  const group = new THREE.Group();
  const arterial = material(0x9c2b2b, 0.035);
  for (const [parts, made] of [
    [arteries, arterial],
    [veins, material(0x4c2240, 0.008)],
  ] as const) {
    const merged = parts.length ? mergeGeometries(parts) : null;
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, made);
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return {
    group,
    bollards,
    update(now) {
      time.value = now;
    },
  };
}

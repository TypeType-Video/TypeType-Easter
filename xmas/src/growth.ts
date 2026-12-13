import * as THREE from "three";
import { mergeParts } from "./core/merge";
import { type Random, seeded } from "./core/random";
import { indices, times } from "./core/range";
import { fleshenRoots } from "./flesh-earth";
import { sunken } from "./sky-light";
import type { Surface } from "./surface";

const CHUNK = 4;
const AHEAD = 10;
const BEHIND = 6;
const DOWN = new THREE.Vector3(0, -1, 0);

export type Growth = { update(z: number): void };

type Chunk = { roots: THREE.Mesh };

const point = new THREE.Vector3();
const normal = new THREE.Vector3();

function taper(
  curve: THREE.Curve<THREE.Vector3>,
  segments: number,
  radius: number,
  end: number,
): THREE.BufferGeometry {
  const tube = new THREE.TubeGeometry(curve, segments, radius, 5, false);
  const position = tube.getAttribute("position");
  const centre = new THREE.Vector3();
  for (const i of indices(0, position.count)) {
    const t = Math.floor(i / 6) / segments;
    curve.getPointAt(Math.min(1, t), centre);
    const shrink =
      (1 - (1 - end) * t) *
      (1 + 0.28 * Math.sin(t * 23 + radius * 900) * Math.sin(t * 7.3 + radius * 310));
    position.setXYZ(
      i,
      centre.x + (position.getX(i) - centre.x) * shrink,
      centre.y + (position.getY(i) - centre.y) * shrink,
      centre.z + (position.getZ(i) - centre.z) * shrink,
    );
  }
  tube.computeVertexNormals();
  return tube;
}

function hanger(surface: Surface, random: Random, v: number, parts: THREE.BufferGeometry[]): void {
  const side = random() < 0.5 ? -1 : 1;
  const reach = random() ** 1.6;
  const u = (surface.sides + side * reach * surface.sides * 0.17) % surface.sides;
  surface.at(u, v, point, normal);
  const length = 0.04 + random() * (0.06 + 0.3 * reach);
  const thick = 0.0035 + random() * 0.008;
  const start = point.clone().addScaledVector(normal, -0.03);
  const out = point.clone().addScaledVector(normal, 0.015 + random() * 0.03);
  const points = [start, out];
  for (const k of indices(1, 4 + 1)) {
    const t = k / 4;
    points.push(
      out
        .clone()
        .addScaledVector(DOWN, length * t ** 1.3)
        .add(new THREE.Vector3((random() - 0.5) * 0.03 * t, 0, (random() - 0.5) * 0.03 * t)),
    );
  }
  const curve = new THREE.CatmullRomCurve3(points);
  parts.push(taper(curve, 10, thick, 0.12));
  const twigs = Math.floor(random() * 4);
  for (const _ of indices(0, twigs)) {
    const from = curve.getPointAt(0.3 + random() * 0.6);
    const away = new THREE.Vector3(
      random() - 0.5,
      -0.4 - random() * 0.6,
      random() - 0.5,
    ).normalize();
    const size = 0.02 + random() * 0.06;
    const twig = new THREE.CatmullRomCurve3([
      from,
      from.clone().addScaledVector(away, size * 0.5),
      from
        .clone()
        .addScaledVector(away, size)
        .add(new THREE.Vector3(0, -size * 0.4, 0)),
    ]);
    parts.push(taper(twig, 4, thick * 0.35, 0.1));
  }
}

function creeper(surface: Surface, random: Random, v: number, parts: THREE.BufferGeometry[]): void {
  const side = random() < 0.5 ? 0.25 : 0.75;
  const state = { u: surface.sides * (side + (random() - 0.5) * 0.3), w: v };
  const heading = (random() - 0.5) * 1.2;
  const steps = 8 + Math.floor(random() * 14);
  const points: THREE.Vector3[] = [];
  for (const k of indices(0, steps + 1)) {
    surface.at(state.u, state.w, point, normal);
    const sink = k === 0 || k === steps ? -0.02 : 0.006 + 0.004 * Math.sin(k * 1.3);
    points.push(point.clone().addScaledVector(normal, sink));
    state.w += Math.cos(heading + Math.sin(k * 0.7) * 0.5) * 0.9;
    state.u += Math.sin(heading + Math.sin(k * 0.7) * 0.5) * 0.35;
  }
  parts.push(taper(new THREE.CatmullRomCurve3(points), steps * 3, 0.005 + random() * 0.009, 0.35));
}

export function createGrowth(
  scene: THREE.Object3D,
  surface: Surface,
  random: Random,
  wood: THREE.Texture,
): Growth {
  const base = Math.floor(random() * 2 ** 31);
  const rootMaterial = sunken(
    new THREE.MeshStandardMaterial({ map: wood, color: 0x8c7058, roughness: 0.55 }),
  );
  fleshenRoots(rootMaterial);
  const chunks = new Map<number, Chunk>();
  const span = CHUNK / surface.step;

  const build = (index: number): Chunk => {
    const rand = seeded(base + index * 7919);
    const from = surface.first + index * span;
    const along = (): number => Math.min(surface.last - 1, from + rand() * span);
    const parts: THREE.BufferGeometry[] = [];
    times(34, () => hanger(surface, rand, along(), parts));
    times(9, () => creeper(surface, rand, along(), parts));
    const roots = new THREE.Mesh(mergeParts(parts, "root"), rootMaterial);
    scene.add(roots);
    return { roots };
  };
  const drop = (chunk: Chunk): void => {
    scene.remove(chunk.roots);
    chunk.roots.geometry.dispose();
  };

  return {
    update(z) {
      const at = surface.ringOf(z);
      const lowest = Math.max(0, Math.floor((at - BEHIND / surface.step - surface.first) / span));
      const highest = Math.floor(
        (Math.min(surface.last, at + AHEAD / surface.step) - surface.first) / span,
      );
      for (const [index, chunk] of chunks) {
        if (index < lowest || index > highest) {
          drop(chunk);
          chunks.delete(index);
        }
      }
      for (const index of indices(lowest, highest + 1))
        if (!chunks.has(index)) chunks.set(index, build(index));
    },
  };
}

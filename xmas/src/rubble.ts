import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { mergeParts } from "./core/merge";
import type { Random } from "./core/random";
import { indices } from "./core/range";
import { END, floorY, type Path, STAIR_END } from "./path";
import { rock } from "./rock";

export type Obstacle = { x: number; z: number; r: number };

const BODY = 0.25;
export const FEET = 0.16;
const SOLID = 0.1;
const LANE = 0.1;

function stone(
  random: Random,
  size: number,
  x: number,
  z: number,
): { geometry: THREE.BufferGeometry; reach: number } {
  const base = new THREE.IcosahedronGeometry(1, 2);
  base.deleteAttribute("normal");
  base.deleteAttribute("uv");
  const geometry = mergeVertices(base);
  const position = geometry.getAttribute("position");
  const offset = random() * 100;
  const roughness = 0.35 + random() * 0.45;
  const squash = 0.5 + random() * 0.3;
  const stretch = 0.8 + random() * 0.5;
  const cuts = Array.from({ length: 3 + Math.floor(random() * 3) }, () => {
    const normal = new THREE.Vector3(
      random() * 2 - 1,
      random() * 1.6 - 0.4,
      random() * 2 - 1,
    ).normalize();
    return { normal, depth: 0.55 + random() * 0.3 };
  });
  const point = new THREE.Vector3();
  for (const i of indices(0, position.count)) {
    const px = position.getX(i);
    const py = position.getY(i);
    const pz = position.getZ(i);
    const k =
      1 +
      rock(px * 1.6 + offset, py * 1.6, pz * 1.6 - offset) * roughness +
      rock(px * 4 - offset, py * 4, pz * 4 + offset) * 0.12;
    point.set(px * k, py * k, pz * k);
    for (const { normal, depth } of cuts) {
      const over = point.dot(normal) - depth;
      if (over > 0) point.addScaledVector(normal, -over);
    }
    position.setXYZ(i, point.x * stretch, Math.max(-0.35, point.y * squash), point.z / stretch);
  }
  const turn = random() * Math.PI * 2;
  geometry.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(x, floorY(z) + size * (0.3 * squash), z),
      new THREE.Quaternion().setFromEuler(
        new THREE.Euler((random() - 0.5) * 0.3, turn, (random() - 0.5) * 0.3),
      ),
      new THREE.Vector3(size, size, size),
    ),
  );
  geometry.computeVertexNormals();
  const normal = geometry.getAttribute("normal");
  const uv = new Float32Array(position.count * 2);
  for (const i of indices(0, position.count)) {
    const nx = Math.abs(normal.getX(i));
    const ny = Math.abs(normal.getY(i));
    const nz = Math.abs(normal.getZ(i));
    const [u, v] =
      nx >= ny && nx >= nz
        ? [position.getZ(i), position.getY(i)]
        : ny >= nz
          ? [position.getX(i), position.getZ(i)]
          : [position.getX(i), position.getY(i)];
    uv.set([u / 0.6, v / 0.6], i * 2);
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return { geometry, reach: size * Math.max(stretch, 1 / stretch) * 1.05 };
}

export function rubble(
  material: THREE.Material,
  random: Random,
  path: Path,
  clear: (x: number, z: number) => boolean,
): { mesh: THREE.Mesh; obstacles: Obstacle[] } {
  const { centerX, halfWidth } = path;
  const parts: THREE.BufferGeometry[] = [];
  const obstacles: Obstacle[] = [];
  const phase = random() * 100;
  const lane = (z: number): number =>
    centerX(z) + rock(z * 0.35 + phase, phase, 1.7) * 1.2 * (halfWidth(z) - BODY);
  const place = (x: number, z: number, size: number): void => {
    if (!clear(x, z)) return;
    if (size >= SOLID) {
      const { geometry, reach } = stone(random, size, x, z);
      if (Math.abs(x - lane(z)) < reach * 0.85 + FEET + LANE) return;
      obstacles.push({ x, z, r: reach * 0.85 });
      parts.push(geometry);
      return;
    }
    parts.push(stone(random, size, x, z).geometry);
  };
  const lognormal = (low: number, high: number): number => low * (high / low) ** (random() ** 1.15);

  for (
    const zAt = { z: STAIR_END - 0.8 - random() * 2 };
    zAt.z > END + 0.9;
    zAt.z -= 1.3 + random() * 2.7
  ) {
    const z = zAt.z;
    const side = random() < 0.5 ? -1 : 1;
    const count = 5 + Math.floor(random() * 10);
    for (const _ of indices(0, count)) {
      const pz = z + (random() - 0.5) * 1.4;
      const fromWall = random() ** 1.6 * 0.55;
      const size = lognormal(0.05, 0.36) * (1 - fromWall * 0.8);
      place(centerX(pz) + side * (halfWidth(pz) - 0.06 - fromWall), pz, size);
    }
    if (random() < 0.22) {
      const pz = z - 0.6;
      place(centerX(pz) + (random() - 0.5) * halfWidth(pz), pz, 0.2 + random() * 0.14);
    }
  }
  for (const _ of indices(0, 90)) {
    const z = STAIR_END - 0.3 - random() * (STAIR_END - END - 0.8);
    place(centerX(z) + (random() * 2 - 1) * (halfWidth(z) - 0.05), z, 0.018 + random() ** 2 * 0.05);
  }
  return { mesh: new THREE.Mesh(mergeParts(parts, "rubble"), material), obstacles };
}

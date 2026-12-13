import * as THREE from "three";
import { smoothstep } from "../core/ease";
import type { Random } from "../core/random";
import { indices, rangeTo } from "../core/range";
import { type Surface, surfaceOf } from "../surface";
import { hepatocyteMaterial, sinusoidWall } from "./sinusoid-materials";
import { tubeGeometry } from "./tube-geometry";

const SHORTEST = 8;
const SPREAD = 2;
const SINUSOID_RADIUS = 0.75;
const SIDES = 72;
const RING = 0.05;
const DISSE = 0.13;
const NUCLEUS_EVERY = 1.6;
const NUCLEUS_HEIGHT = 0.16;

export type Sinusoid = {
  readonly mesh: THREE.Group;
  readonly surface: Surface;
  readonly start: number;
  readonly end: number;
  centerX(z: number): number;
  centerY(z: number): number;
  floorY(z: number): number;
  ceilingY(z: number): number;
  radiusAt(z: number, a: number): number;
};

function tube(
  sides: number,
  start: number,
  end: number,
  center: (z: number) => [number, number],
  radius: (z: number, a: number) => number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const coords: number[] = [];
  const state = { rings: 0 };
  for (const z of rangeTo(start + 0.1, end - RING, -RING)) {
    const [cx, cy] = center(z);
    for (const i of indices(0, sides + 1)) {
      const a = (Math.PI * 2 * (i % sides)) / sides;
      const r = radius(z, a);
      positions.push(cx + r * Math.sin(a), cy + r * Math.cos(a), z);
      coords.push((i / sides) * Math.PI * 2 * SINUSOID_RADIUS, z, a);
    }
    state.rings += 1;
  }
  const geometry = tubeGeometry(state.rings, sides, {
    position: [positions, 3],
    aCoord: [coords, 3],
  });
  return geometry;
}

export function createSinusoid(random: Random, origin: THREE.Vector3): Sinusoid {
  const start = origin.z;
  const end = start - (SHORTEST + random() * SPREAD);
  const bend = {
    side: 0.9 + random() * 0.6,
    sidePhase: random() * 6.28,
    risePhase: random() * 6.28,
    rise: 0.5 + random() * 0.4,
  };
  const centerX = (z: number): number =>
    origin.x +
    bend.side * (Math.sin((start - z) * 0.21 + bend.sidePhase) - Math.sin(bend.sidePhase));
  const centerY = (z: number): number =>
    origin.y +
    bend.rise * (Math.sin((start - z) * 0.17 + bend.risePhase) - Math.sin(bend.risePhase));
  const center = (z: number): [number, number] => [centerX(z), centerY(z)];
  const nuclei: { z: number; a: number; w: number }[] = [];
  for (const at = { z: start - 1 }; at.z > end; at.z -= NUCLEUS_EVERY * (0.6 + random() * 0.8))
    nuclei.push({ z: at.z, a: random() * Math.PI * 2, w: 0.7 + random() * 0.5 });
  const radius = (z: number, a: number): number => {
    const live = { bulge: 0 };
    for (const n of nuclei) {
      const dz = (z - n.z) / (0.55 * n.w);
      if (Math.abs(dz) > 3) continue;
      const da = (Math.atan2(Math.sin(a - n.a), Math.cos(a - n.a)) * SINUSOID_RADIUS) / (0.4 * n.w);
      live.bulge += NUCLEUS_HEIGHT * Math.exp(-dz * dz - da * da);
    }
    const floor = smoothstep(2.5, 3.1, Math.abs(Math.atan2(Math.sin(a), Math.cos(a))));
    return (
      SINUSOID_RADIUS * (1 + 0.08 * Math.sin(z * 0.9 + a * 2) * Math.sin(z * 0.37)) -
      live.bulge * (1 - 0.6 * floor)
    );
  };

  const wallGeometry = tube(SIDES, start, end, center, radius);
  const wall = sinusoidWall(start, end);

  const disseGeometry = tube(48, start, end, center, (z, a) => radius(z, a) + DISSE);
  const liver = hepatocyteMaterial();

  const group = new THREE.Group();
  for (const [geometry, material] of [
    [wallGeometry, wall],
    [disseGeometry, liver],
  ] as const) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  group.visible = false;
  return {
    mesh: group,
    surface: {
      ...surfaceOf(wallGeometry, SIDES, start + 0.1, RING, start - 0.2, end - 0.3),
      rigid: true,
    },
    start,
    end,
    centerX,
    centerY,
    floorY: (z) => centerY(z) - radius(z, Math.PI),
    ceilingY: (z) => centerY(z) + radius(z, 0),
    radiusAt: radius,
  };
}

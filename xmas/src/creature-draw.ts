import * as THREE from "three";
import { batch, leg, limb, pose, segment } from "./bug-kit";
import { shapes } from "./bug-shapes";
import { indices } from "./core/range";
import { sunkenStandard } from "./sky-light";
import type { Body } from "./surface";
import { behind, type Trail } from "./trail";

export const LINKS = 26;
export const GAP = 0.0105;
const ROACH_LEGS = [
  [0.006, 0.011, 0.75, 0.02],
  [0.007, 0.003, -0.1, 0.024],
  [0.006, -0.005, -0.95, 0.032],
] as const;

export type Roach = Body & { rest: number; dash: number; speed: number; twitch: number };
export type Centipede = Body & { trail: Trail; burst: number; wave: number; speed: number };

export type CreatureDraw = {
  roaches(list: readonly Roach[], time: number): void;
  centipedes(list: readonly Centipede[]): void;
};

export function createCreatureDraw(
  group: THREE.Group,
  roachCount: number,
  centipedeCount: number,
): CreatureDraw {
  const limbShape = shapes.limb();
  const roachBodies = batch(group, shapes.roach(), sunkenStandard(0x1c0d05, 0.28, 0.2), roachCount);
  const roachLegs = batch(group, limbShape, sunkenStandard(0x2a170b, 0.45), roachCount * 14);
  const plates = batch(
    group,
    shapes.plate(),
    sunkenStandard(0x2e1508, 0.3, 0.15),
    centipedeCount * LINKS,
  );
  const feelers = batch(
    group,
    limbShape,
    sunkenStandard(0x2e1a0c, 0.5),
    centipedeCount * (LINKS * 4 + 2),
  );
  const matrix = new THREE.Matrix4();
  const joint = new THREE.Matrix4();
  const point = new THREE.Vector3();
  const before = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const spare = new THREE.Vector3();

  function roach(r: Roach, time: number): void {
    const base = pose(r, 0.004);
    roachBodies.put(base);
    const cycle = (r.phase * Math.PI * 2) / 0.02;
    ROACH_LEGS.forEach(([x, z, rest, length], pair) => {
      for (const side of [1, -1]) {
        const tripod = (pair + (side > 0 ? 0 : 1)) % 2 === 0 ? 0 : Math.PI;
        const swing = rest + Math.sin(cycle + tripod) * 0.3;
        leg(
          roachLegs,
          matrix,
          base,
          side,
          x,
          0.005,
          z,
          swing,
          length,
          -0.004,
          Math.max(0, Math.cos(cycle + tripod)) * 0.004,
          0.0009,
        );
      }
    });
    const flick =
      Math.sin(time * 7 + r.twitch) * 0.18 + Math.sin(time * 13.1 + r.twitch * 2) * 0.08;
    for (const side of [1, -1])
      roachLegs.put(
        limb(
          base,
          matrix,
          0.002,
          0.006,
          0.023,
          side,
          Math.PI / 2 - 0.35 + flick * side,
          -0.2,
          0.034,
          0.0005,
        ),
      );
  }

  function centipede(c: Centipede): void {
    const live = { previous: before.copy(c.position).addScaledVector(c.forward, GAP) };
    for (const k of indices(0, LINKS)) {
      behind(c.trail, c.position, k * GAP, point, normal);
      const taper = k === 0 ? 1.15 : 1 - (k / LINKS) * 0.35;
      spare.copy(point).addScaledVector(normal, 0.002);
      plates.put(segment(matrix, live.previous, spare, normal, taper));
      const base = segment(joint, live.previous, spare, normal, 1);
      const cycle = (c.phase * Math.PI * 2) / 0.024 - k * 0.6;
      if (k > 0)
        for (const side of [1, -1]) {
          const step = cycle + (side > 0 ? 0 : Math.PI);
          leg(
            feelers,
            matrix,
            base,
            side,
            0.008 * taper,
            0.003,
            0,
            Math.sin(step) * 0.45 - 0.15,
            0.018,
            -0.002,
            Math.max(0, Math.cos(step)) * 0.003,
            0.0006,
          );
        }
      else
        for (const side of [1, -1])
          feelers.put(
            limb(base, matrix, 0.004, 0.004, 0.007, side, Math.PI / 2 - 0.45, -0.15, 0.03, 0.0006),
          );
      live.previous = before.copy(spare);
    }
  }

  return {
    roaches(list, time) {
      roachBodies.begin();
      roachLegs.begin();
      for (const r of list) roach(r, time);
      roachBodies.end();
      roachLegs.end();
    },
    centipedes(list) {
      plates.begin();
      feelers.begin();
      for (const c of list) centipede(c);
      plates.end();
      feelers.end();
    },
  };
}

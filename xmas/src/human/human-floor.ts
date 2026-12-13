import RAPIER from "@dimforge/rapier3d-compat";
import type * as THREE from "three";
import { indices } from "../core/range";
import { groups, WALL } from "./human-parts";

const PATCH = 4;
const CELLS = 48;
const MOVE = 0.5;
const SETTLE = 0.01;

export type FloorShape = (x: number, z: number) => number;

export type Floor = {
  update(at: THREE.Vector3, ground: number, shape: FloorShape | null, on: boolean): void;
};

export function createFloor(world: RAPIER.World): Floor {
  const heights = new Float32Array((CELLS + 1) * (CELLS + 1));
  const state: {
    collider: RAPIER.Collider | null;
    x0: number;
    z0: number;
    level: number;
    builtFor: FloorShape | null;
  } = { collider: null, x0: Number.NaN, z0: Number.NaN, level: Number.NaN, builtFor: null };
  const lay = (x: number, z: number, ground: number, shape: FloorShape | null): void => {
    const cell = PATCH / CELLS;
    for (const j of indices(0, CELLS + 1))
      for (const i of indices(0, CELLS + 1))
        heights[i + j * (CELLS + 1)] =
          (shape ? shape(x - PATCH / 2 + j * cell, z - PATCH / 2 + i * cell) : ground) - ground;
    if (state.collider) world.removeCollider(state.collider, false);
    const desc = RAPIER.ColliderDesc.heightfield(CELLS, CELLS, heights, {
      x: PATCH,
      y: 1,
      z: PATCH,
    });
    state.collider = world.createCollider(
      desc.setTranslation(x, ground, z).setFriction(0.9).setCollisionGroups(groups(WALL, 0xffff)),
    );
    state.x0 = x;
    state.z0 = z;
    state.level = ground;
    state.builtFor = shape;
  };
  return {
    update(at, ground, shape, on) {
      if (!on) {
        if (state.collider) world.removeCollider(state.collider, false);
        state.collider = null;
        return;
      }
      const away = !(Math.hypot(at.x - state.x0, at.z - state.z0) < MOVE);
      const settled = shape !== null || Math.abs(ground - state.level) < SETTLE;
      if (!state.collider || away || !settled || shape !== state.builtFor)
        lay(at.x, at.z, ground, shape);
    },
  };
}

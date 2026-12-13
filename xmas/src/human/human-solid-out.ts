import * as THREE from "three";
import { indices } from "../core/range";
import { HARD } from "./human-parts";
import type { Ragdoll } from "./human-ragdoll";

const SLACK = 0.015;

const out = new THREE.Vector3();

export function keepOutOfSolids(ragdoll: Ragdoll): void {
  const { world, parts } = ragdoll;
  for (const part of parts.values()) {
    const state = { depth: 0 };
    world.contactPairsWith(part.collider, (other) => {
      if (((other.collisionGroups() >>> 16) & HARD) === 0) return;
      world.contactPair(part.collider, other, (manifold, flipped) => {
        for (const i of indices(0, manifold.numContacts())) {
          const sunk = -manifold.contactDist(i);
          if (sunk <= state.depth) continue;
          state.depth = sunk;
          const n = manifold.normal();
          const sign = flipped ? 1 : -1;
          out.set(sign * n.x, sign * n.y, sign * n.z);
        }
      });
    });
    if (state.depth <= SLACK) continue;
    const move = state.depth - SLACK;
    const t = part.body.translation();
    part.body.setTranslation(
      { x: t.x + out.x * move, y: t.y + out.y * move, z: t.z + out.z * move },
      true,
    );
    const v = part.body.linvel();
    const into = Math.min(0, v.x * out.x + v.y * out.y + v.z * out.z);
    part.body.setLinvel(
      { x: v.x - into * out.x, y: v.y - into * out.y, z: v.z - into * out.z },
      true,
    );
  }
}

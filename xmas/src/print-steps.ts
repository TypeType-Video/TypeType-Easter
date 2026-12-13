import type RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { indices } from "./core/range";
import type { Human } from "./human/human";
import { HARD } from "./human/human-parts";
import type { SegmentName } from "./human/human-segments";
import type { PrintKind, Prints } from "./prints";

const SPACING = 0.35;
const KNEE = 0.12;
const TOUCH = 0.01;
const STEEP = 0.4;

const LIMBS: readonly (readonly [SegmentName, PrintKind])[] = [
  ["footL", "sole"],
  ["footR", "sole"],
  ["handL", "palm"],
  ["handR", "palm"],
  ["shinL", "knee"],
  ["shinR", "knee"],
];

export function createSteps(
  human: Human,
  prints: Prints,
  takes: (at: THREE.Vector3) => boolean,
): { update(): void } {
  const { world, parts } = human.ragdoll;
  const own = new Set<number>([...parts.values()].map((part) => part.collider.handle));
  const last = new Map<SegmentName, THREE.Vector3>();
  const down = new Set<SegmentName>();
  const at = new THREE.Vector3();
  const touch = new THREE.Vector3();
  const up = new THREE.Vector3();
  const along = new THREE.Vector3();
  const knee = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const spin = new THREE.Quaternion();

  const touching = (collider: RAPIER.Collider, near: THREE.Vector3 | null): boolean => {
    const state = { count: 0 };
    at.set(0, 0, 0);
    up.set(0, 0, 0);
    world.contactPairsWith(collider, (other) => {
      if (own.has(other.handle) || ((other.collisionGroups() >>> 16) & HARD) !== 0) return;
      world.contactPair(collider, other, (manifold, flipped) => {
        const n = manifold.normal();
        const sign = flipped ? 1 : -1;
        for (const i of indices(0, manifold.numContacts())) {
          if (manifold.contactDist(i) > TOUCH) continue;
          const point = flipped ? manifold.localContactPoint2(i) : manifold.localContactPoint1(i);
          if (!point) continue;
          const r = collider.rotation();
          const c = collider.translation();
          touch
            .set(point.x, point.y, point.z)
            .applyQuaternion(spin.set(r.x, r.y, r.z, r.w))
            .add(c);
          if (near && touch.distanceTo(near) > KNEE) continue;
          at.add(touch);
          up.x += sign * n.x;
          up.y += sign * n.y;
          up.z += sign * n.z;
          state.count += 1;
        }
      });
    });
    if (state.count > 0) at.divideScalar(state.count);
    return state.count > 0;
  };

  return {
    update() {
      for (const [name, kind] of LIMBS) {
        const part = parts.get(name);
        if (!part) continue;
        const r = part.body.rotation();
        turn.set(r.x, r.y, r.z, r.w);
        const t = part.body.translation();
        if (kind === "knee")
          knee.copy(part.piece.joint).sub(part.piece.centre).applyQuaternion(turn).add(t);
        if (!touching(part.collider, kind === "knee" ? knee : null)) {
          down.delete(name);
          continue;
        }
        const landing = !down.has(name);
        down.add(name);
        const before = last.get(name);
        if (
          !landing ||
          (before && before.distanceTo(at) < SPACING) ||
          up.normalize().y < STEEP ||
          !takes(at)
        )
          continue;
        last.set(name, (before ?? new THREE.Vector3()).copy(at));
        along.copy(part.piece.b).sub(part.piece.a).applyQuaternion(turn);
        if (kind !== "knee") at.set(t.x, at.y, t.z);
        prints.press(kind, at, up, along);
      }
    },
  };
}

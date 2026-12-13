import * as THREE from "three";
import type { Frames } from "./human-kinematics";
import type { HumanModel } from "./human-model";
import type { SegmentName } from "./human-segments";

const GRIP = 0.5;
const HAND = { L: "handL", R: "handR" } as const;

export type Palm = { readonly at: THREE.Vector3; readonly fingers: THREE.Vector3 };

export type Hands = {
  readonly palms: readonly Palm[];
  readonly grip: { L: number; R: number };
  hold(held: readonly { readonly part: SegmentName }[], dt: number): void;
  follow(frames: Frames): void;
};

export function createHands(model: HumanModel): Hands {
  const hands = (["handL", "handR"] as const).map((part) => {
    const piece = model.pieces.get(part);
    if (!piece) throw new Error(`${part} missing`);
    return {
      part,
      reach: piece.b.clone().sub(piece.centre),
      palm: { at: new THREE.Vector3(), fingers: new THREE.Vector3() },
    };
  });
  const grip = { L: 0, R: 0 };
  return {
    palms: hands.map((h) => h.palm),
    grip,
    hold(held, dt) {
      const blend = 1 - Math.exp(-8 * dt);
      for (const side of ["L", "R"] as const) {
        const holding = held.some((h) => h.part === HAND[side]) ? 1 : 0;
        grip[side] += (holding * GRIP - grip[side]) * blend;
      }
    },
    follow(frames) {
      for (const hand of hands) {
        const f = frames.get(hand.part);
        if (!f) continue;
        hand.palm.at.copy(f.p);
        hand.palm.fingers.copy(hand.reach).applyQuaternion(f.q).add(f.p);
      }
    },
  };
}

import type * as THREE from "three";
import { smoothstep } from "../core/ease";
import type { Walker } from "../walk";
import type { Skin } from "./skin";

const SHOVES = 0.2;
const SHOVED_FROM = 0.75;
const STIFF = 0.82;
const FARTHEST = 0.41;
const OPENS = 0.5;
const THROWN = 1.1;
const HURLS = 5;
const PAST = 0.3;
const REACHES = 0.5;
const APART = 0.1;
const RIPS = 0.2;
const PALM = 0.03;

export type Reach = { hold: number; readonly left: THREE.Vector3; readonly right: THREE.Vector3 };

export type SkinPlay = {
  readonly speed: number;
  meet(walker: Walker, before: number, dt: number, resisting: boolean): boolean;
  reach(out: Reach): Reach;
};

export function createSkinPlay(skin: Skin): SkinPlay {
  const state = { speed: 0, z: Number.POSITIVE_INFINITY };
  return {
    get speed() {
      return state.speed;
    },
    meet(walker, before, dt, resisting) {
      const away = before - skin.touch;
      const near = smoothstep(SHOVED_FROM, 0.1, away);
      const open = skin.torn > OPENS;
      const goal = open ? THROWN : SHOVES * near * (resisting ? 0 : 1);
      state.speed += (goal - state.speed) * (1 - Math.exp(-HURLS * dt));
      const own = before - walker.z;
      const give = open ? 1 : 1 - STIFF * skin.stretch;
      const stepped = before - (Math.max(0, own) + state.speed * dt) * give + Math.max(0, -own);
      walker.z = open ? stepped : Math.max(skin.touch - FARTHEST, stepped);
      state.z = walker.z;
      return walker.z < skin.centre.z - PAST;
    },
    reach(out) {
      const close = smoothstep(skin.touch + REACHES, skin.touch + 0.1, state.z);
      const apart = APART + RIPS * smoothstep(0, 0.6, skin.torn);
      out.hold = close * (1 - smoothstep(0.7, 1, skin.torn));
      for (const [hand, side] of [
        [out.left, -1],
        [out.right, 1],
      ] as const)
        hand.set(
          skin.centre.x + side * apart,
          skin.centre.y - 0.03,
          Math.min(skin.centre.z + PALM, state.z - skin.arm),
        );
      return out;
    },
  };
}

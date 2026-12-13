import type * as THREE from "three";
import { nextTurn } from "../core/slices";
import { act } from "./feast-folk-acts";
import { carveGuest } from "./feast-folk-body";
import { puppet } from "./feast-folk-ink";
import { bend, rootOf } from "./feast-folk-joints";
import { TABLE } from "./feast-folk-seats";
import { pick } from "./pick";

export async function seatFolk(group: THREE.Group, hands: readonly THREE.Vector4[]) {
  const folk = await Promise.all(
    TABLE.map(async (guest) => {
      await nextTurn();
      const { group: body, bones } = puppet(carveGuest(guest));
      group.add(body);
      return { guest, bones, root: rootOf(guest) };
    }),
  );
  return {
    update(time: number, spilt: number): void {
      folk.forEach(({ guest, bones, root }, i) => {
        bend(bones, root, act(guest, time, spilt));
        const at = pick(bones, 7).elements;
        hands[i]?.set(at[12], at[14], 5 + Math.max(0, at[13]) * 0.14, at[13]);
      });
    },
  };
}

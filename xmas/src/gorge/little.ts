import type * as THREE from "three";
import { clamp } from "../core/ease";
import { BONES } from "./art";
import { gesture } from "./gesture";
import { neck, neckRoot } from "./lamp-pose";
import { paintLittle } from "./little-face";
import type { Moment } from "./moment";
import { moodOf } from "./mood";
import { card, screen } from "./pixel";
import type { Workshop } from "./workshop";

export function createLittle(shop: Workshop) {
  const face = screen(52, 48);
  const { mesh, tint } = card(face, true);
  tint.set(0.96, 1, 1.08);
  return {
    mesh,
    draw(m: Moment, look: THREE.Vector3): void {
      mesh.visible = m.duel > 0.02;
      if (!mesh.visible) return;
      const at = m.little.clone();
      const x = look.x - at.x;
      const y = look.y - at.y;
      const gaze = { x: clamp(x * 0.35, -1, 1), y: clamp(-y * 0.5, -1, 1) };
      const yaw = clamp(Math.round(x * 0.45), -2, 2);
      const pitch = clamp(Math.round(y * 0.5), -1, 1);
      at.z += m.since[1] >= 0 ? 0.4 * Math.exp(-m.since[1] * 9) * m.duel : 0;
      paintLittle(face, moodOf(m, 1, gaze), yaw, pitch);
      mesh.position.copy(at);
      const root = neckRoot(m.head);
      shop.limb(neck(m.head, at), BONES.neck, BONES.neck, shop.knobs.hand);
      shop.cuts.put(shop.knobs.hand, root.x, root.y, m.head.z - 0.03, 0);
      const arm = gesture(2, m.t, m.shape, at);
      shop.limb(arm.limb, BONES.small, BONES.small, shop.knobs.tiny);
      shop.cuts.put(shop.knobs.tiny, arm.limb.from.x, arm.limb.from.y, at.z + 0.08, 0);
      const hand = shop.grab(arm.limb, shop.claws.nip, arm.since < 0.1 ? 1 : 0.3);
      if (arm.item) shop.hold(arm.item, hand.x, hand.y, hand.z);
    },
  };
}

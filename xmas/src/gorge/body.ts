import * as THREE from "three";
import { drawClimb, drawWork } from "./arms";
import { createBubble } from "./bubble";
import { drawPincers, drawStrands } from "./flesh-hands";
import { gesture } from "./gesture";
import { createHead } from "./head";
import { createLittle } from "./little";
import type { Moment } from "./moment";
import { createWorkshop } from "./workshop";

export function createBody(grips: readonly THREE.Vector4[]) {
  const group = new THREE.Group();
  const shop = createWorkshop(grips);
  const head = createHead();
  const little = createLittle(shop);
  const bubble = createBubble();
  group.add(head.group, shop.group, little.mesh, bubble.mesh);
  return {
    group,
    draw(m: Moment, looks: readonly [THREE.Vector3, THREE.Vector3], view: THREE.Vector3): void {
      group.visible = m.after < 0;
      if (!group.visible) return;
      const seen = m.far > 0.1 && m.bar < 67.7;
      const base = new THREE.Vector3(m.head.x, m.head.y, m.head.z);
      const work = [0, 1].map((arm) => gesture(arm, m.t, m.shape, base));
      shop.begin(view);
      head.draw(m, looks[0], work, seen);
      if (seen) drawClimb(shop, m);
      if (seen && m.bar > 0.4 && m.bar < 66.2) drawWork(shop, m, work);
      little.draw(m, looks[1]);
      drawPincers(shop, m);
      drawStrands(shop, m);
      shop.end();
      bubble.draw(m);
    },
  };
}

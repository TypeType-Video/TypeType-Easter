import * as THREE from "three";
import type { Dream } from "./dream";
import { hang } from "./dream";
import { MOUTH } from "./feast-size";
import type { Solid } from "./solids";
import { DOOR } from "./white-size";

export const LEAF: readonly Solid[] = [{ box: [-DOOR - 0.04, -1.04, -DOOR + 0.05, -0.46] }];

export function enterFeast(d: Dream): void {
  const { live, player, feast, orbs } = d;
  live.mode = "feast";
  player.pos.set(live.x, 0, MOUTH - 0.02);
  player.basis.identity();
  hang(feast.group, d.still);
  hang(d.upper, d.fromFeast);
  d.rig.feast();
  for (const o of orbs) if (o.state.held === "held") o.pos.applyMatrix4(d.fromFeast);
  orbs[3]?.at.copy(feast.lamp);
}

const UP = new THREE.Vector3(0, 1, 0);

export function wakeUp(d: Dream): void {
  const { live, player, feast, white, orbs } = d;
  const from = player.pos.clone();
  live.mode = "end";
  live.endT = 0;
  player.basis.identity();
  hang(d.upper, d.still);
  feast.group.visible = false;
  player.pos.set(0.2, 0, 0.95);
  const turn = player.yaw - Math.PI;
  player.yaw = Math.PI;
  player.sway = 0;
  d.rig.end();
  white.u.uInk.value = 0;
  white.u.uShape.value = 0;
  white.state.open = 0;
  white.state.swing = 0;
  for (const o of orbs) {
    o.state.held = "held";
    o.pos.sub(from).applyAxisAngle(UP, turn).add(player.pos);
  }
}

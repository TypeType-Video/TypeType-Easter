import * as THREE from "three";
import { groups, LIMP, PROP, STATIC } from "./race-physics";
import type { Racer } from "./race-racer";
import type { RaceWorld } from "./race-world";
import { createStaffRagdoll, type StaffRagdoll } from "./staff-ragdoll";

const thrown = new THREE.Vector3();
const spin = new THREE.Vector3();

export type Spill = {
  readonly racer: Racer;
  readonly rag: StaffRagdoll;
  readonly side: number;
  t: number;
};

export function spill(w: RaceWorld, r: Racer, side: number): void {
  const { physics, spills, player, sfx } = w;
  const rider = r.chair.rider;
  if (!rider || r.out) return;
  r.out = true;
  r.chair.root.updateMatrixWorld(true);
  thrown.set(side * 2.4, 3.4, -r.v * 0.8);
  spin.set(-6, side * 4, side * -5);
  const rag = createStaffRagdoll(
    rider,
    physics.world,
    thrown,
    spin,
    groups(LIMP, STATIC | PROP),
    10,
  );
  spills.push({ racer: r, rag, side, t: 0 });
  const hear = Math.max(0, 1 - Math.abs(r.z - player.z) / 40);
  sfx.crash(hear);
  sfx.oof(hear);
}

export function tumble(w: RaceWorld, dt: number): void {
  for (const s of w.spills) {
    const { racer: r } = s;
    s.t += dt;
    r.v *= Math.exp(-1.6 * dt);
    if (s.t > 8) continue;
    s.rag.read();
    r.chair.tip(Math.min(1, s.t / 0.5), s.side);
  }
}

export function gather(w: RaceWorld): void {
  for (const s of w.spills) {
    const rider = s.racer.chair.rider;
    s.rag.remove();
    s.racer.chair.tip(0, 0);
    if (!rider) continue;
    rider.rest();
    rider.bone("root").position.copy(s.racer.chair.hips);
  }
  w.spills.length = 0;
}

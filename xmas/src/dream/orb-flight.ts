import * as THREE from "three";
import type { Dream } from "./dream";
import { G, ramp, toward } from "./glsl";
import { atSea, type Mode } from "./mode";
import type { Orb } from "./orbs";
import { pick } from "./pick";

const REACH = { there: 0.45, held: 0.3, set: 0.34 };
const SIZE = { there: 0.9, held: 0.3, set: 0.5 };

const fwd = new THREE.Vector3();
const right = new THREE.Vector3();
const up = new THREE.Vector3();
const seen = new THREE.Vector3();
const mixed = new THREE.Color();

function shownAt({ live, player }: Dream, i: number): boolean {
  const m = live.mode;
  if (i === 0) return m === "nursery" || m === "room" || m === "sink";
  if (i === 1) return atSea(m) || m === "fall" || m === "tube";
  if (i === 2) return m === "tube" && live.s > 50;
  return m === "feast" && player.pos.z < -60;
}

function forcedAt({ live, player, feast }: Dream, i: number): boolean {
  const m = live.mode;
  if (i === 0) return m === "sink";
  if (i === 1) return m === "whirl" || m === "tube";
  if (i === 2) return live.s > 88;
  return player.pos.z < feast.lamp.z - 3;
}

function wait(d: Dream, o: Orb, i: number, dt: number): void {
  const m = d.live.mode;
  const here = i < 3 ? m !== "feast" && m !== "end" : m === "feast";
  const shown = shownAt(d, i);
  seen.copy(o.at);
  o.u.uOn.value = toward(o.u.uOn.value, shown ? 1 : 0, 2, dt);
  seen.y += (i === 2 ? -1 : 1) * Math.sin(d.live.t * 1.4 + i) * 0.06;
  o.pos.copy(seen);
  if (!here || !shown) return;
  if (d.camera.position.distanceTo(seen) >= 2.5 && !forcedAt(d, i)) return;
  o.state.held = "held";
  o.state.since = 0;
}

function follow({ live, camera }: Dream, o: Orb, i: number, dt: number): void {
  o.state.since += dt;
  const a = live.t * 0.8 + i * 1.571;
  const r = 0.085;
  seen
    .copy(camera.position)
    .addScaledVector(fwd, 0.82)
    .addScaledVector(right, 0.43 + Math.cos(a) * r)
    .addScaledVector(up, -0.3 + Math.sin(a) * r * 0.8 + Math.sin(live.t * 1.7 + i * 2) * 0.012);
  o.pos.lerp(seen, 1 - Math.exp(-Math.min(14, 2.2 + o.state.since * 5) * dt));
  o.u.uOn.value = toward(o.u.uOn.value, 1, 3, dt);
}

function rest({ live, white }: Dream, o: Orb, i: number, dt: number): void {
  o.state.since += dt;
  seen.copy(white.sketchAt(i));
  o.pos.lerp(seen, 1 - Math.exp(-2.6 * dt));
  const placed = pick(white.su.uPlaced.value, i);
  const full = live.placed === 4 ? 1.1 : 0.5;
  placed.z = toward(placed.z, o.state.since > 0.9 ? full : 0, 1.1, dt);
  o.u.uOn.value = toward(o.u.uOn.value, 1 - ramp(0.2, 0.6, white.state.emerge), 2, dt);
}

function paleness({ live, nursery, white }: Dream): number {
  const m: Mode = live.mode;
  if (m === "nursery" || m === "room") return 0.8 - 0.5 * nursery.state.L;
  if (m === "end") return 1 - 0.7 * white.u.uBright.value;
  if (m === "feast") return 0.35;
  return live.deep ? 0.45 : 0.2;
}

export function flyOrbs(d: Dream, dt: number): void {
  const { camera, live, rig, nursery, white } = d;
  const L = nursery.state.L;
  const feast = live.mode === "feast";
  const carried = { count: 0 };
  fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
  right.set(1, 0, 0).applyQuaternion(camera.quaternion);
  up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  mixed.set(0);
  d.orbs.forEach((o, i) => {
    if (o.state.held === "there") wait(d, o, i, dt);
    if (o.state.held === "held") follow(d, o, i, dt);
    if (o.state.held === "set") rest(d, o, i, dt);
    o.u.uK.value = toward(o.u.uK.value, paleness(d), 2, dt);
    o.m.scale.setScalar(toward(o.m.scale.x, SIZE[o.state.held], 2.5, dt));
    o.m.position.copy(o.pos);
    const lit = o.u.uOn.value * REACH[o.state.held] * (feast ? 0.5 : 1);
    pick(G.uCarry.value, i).set(o.pos.x, o.pos.y, o.pos.z, lit);
    pick(G.uCarryC.value, i).copy(o.u.uInk.value);
    if (o.state.held !== "held") return;
    carried.count += 1;
    mixed.add(o.u.uInk.value);
  });
  rig.hand.position.copy(camera.position).addScaledVector(fwd, 0.5).addScaledVector(right, 0.35);
  if (carried.count) rig.hand.color.copy(mixed.multiplyScalar(1 / carried.count));
  rig.hand.intensity = carried.count ? (feast ? 0.3 : 0.9 * (1 - L * 0.7)) : 0;
  if (live.mode !== "end") {
    rig.shine(live, L, d.player.pos);
    return;
  }
  const { emerge } = white.state;
  const bright = white.u.uBright.value;
  white.state.bright =
    (1 - 0.14 * live.placed - 0.3 * ramp(0.35, 1, emerge)) * (1 - white.state.night);
  rig.wake(bright, emerge);
}

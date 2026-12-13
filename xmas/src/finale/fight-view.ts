import * as THREE from "three";
import { settle } from "../core/ease";
import { t } from "../i18n";
import { type FightWorld, REACH, ROUNDS, worldX } from "./fight-world";
import { W } from "./flat";
import type { Hud } from "./hud";
import { IMPACT } from "./sprawl";

const DIST = 5.4;
const PAN = 2.6;
const eye = new THREE.Vector3();
const aim = new THREE.Vector3();

function at(w: FightWorld, i: number): number {
  return w.limbs.at(i)?.x ?? worldX(w.fighters[i]?.x ?? W / 2);
}

export function poseFighters(w: FightWorld, dt: number, step: number, taken: boolean): void {
  const { bodies, fighters, limbs, live, faces, pillPool, pills, fx, you, room } = w;
  bodies.forEach((b, i) => {
    const f = fighters[i];
    if (!f || limbs.busy(i) || (taken && i === 0)) return;
    b.pose(f, live.time);
    b.holder.position.x = worldX(f.x);
  });
  faces.forEach((face, i) => {
    if (limbs.busy(i) && (fighters[i]?.hp ?? 0) > 0) face.hurt(0.6);
    face.update(step);
  });
  pillPool.forEach((m, i) => {
    const p = pills[i];
    m.visible = p !== undefined;
    if (!p) return;
    m.position.set(worldX(p.x), 0.07, 0.1);
    m.rotation.set(0, 0, p.spin);
  });
  fx.update(step);
  eye.set(worldX(you.x), 1.4, 0);
  room.update(dt, live.time, live.open, eye);
}

export function frameFight(w: FightWorld, step: number, rows: number, shift: THREE.Vector2): void {
  const { limbs, held, live, camera, fx } = w;
  const up = Math.max(limbs.at(0)?.y ?? 0, limbs.at(1)?.y ?? 0);
  aim.set(
    (at(w, 0) + at(w, 1)) / 2,
    Math.max(0, up - 1.6) * 0.5,
    Math.min(REACH, Math.abs(at(w, 0) - at(w, 1))),
  );
  held.lerp(aim, live.clock < 0.05 ? 1 : 1 - Math.exp(-step * 5));
  const mid = held.x;
  const wide = 1 - settle((live.clock - 1.1) / 2);
  const pixel = (2 * DIST * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / Math.max(1, rows);
  const pan = Math.min(PAN, Math.max(-PAN, mid)) + fx.shake.x;
  const rise = 1.2 + held.y * 0.7 + (IMPACT.eye.y - 1.2) * wide + fx.shake.y;
  const x = Math.round(pan / pixel) * pixel;
  const y = Math.round(rise / pixel) * pixel;
  shift.set((pan - x) / pixel, (rise - y) / pixel);
  const far = DIST + (IMPACT.eye.z - DIST) * wide;
  camera.position.set(x, y, far);
  camera.lookAt(camera.position.x, camera.position.y - 0.15, 0);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}

export function tellFight(
  w: FightWorld,
  hud: Hud,
  ended: number,
  last: boolean,
  taken: boolean,
): string {
  const { him, live } = w;
  hud.set({
    under: ended >= 0 && !last ? t.roundOf(live.round + 1, ROUNDS) : "",
    foot: live.up >= 0 && live.clock < live.up + 4.5 ? t.fightFoot : "",
  });
  if (live.up < 0) return "";
  if (live.clock < live.up + 1.1 && ended < 0)
    return ROUNDS > 1 ? t.roundCall(live.round) : t.fight;
  if (taken) return "";
  if (live.lost >= 0) return t.knockedOut;
  return him.hp <= 0 ? t.knockedOutBang : "";
}

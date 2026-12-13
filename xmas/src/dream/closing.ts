import * as THREE from "three";
import type { Dream } from "./dream";
import { ramp, toward } from "./glsl";
import { pick } from "./pick";
import { runTv } from "./tv-show";
import { playPath, REACH } from "./white-play";
import { D } from "./white-size";
import { W } from "./world";

const SPOTS = [
  [0.5, 0.82],
  [0.37, 0.5],
  [0.78, 0.53],
  [0.47, 0.16],
] as const;
const DRAWING = 5.2;
const ALONE = 14;

const ray = new THREE.Vector3();
const hit = new THREE.Vector3();

function hangLight({ live, player, orbs, white }: Dream): void {
  const near = player.pos.z > D - 3.2 && Math.cos(player.yaw - Math.PI) > 0.6;
  const called = live.endT > ALONE || (near && live.endT > 6);
  if (live.placed >= 4 || !called || live.gap <= 1.5) return;
  if (!player.tap && live.gap <= 4.2) return;
  const i = live.placed;
  const [x, y] = pick(SPOTS, i);
  const o = pick(orbs, i);
  live.placed += 1;
  live.gap = 0;
  o.state.held = "set";
  o.state.since = 0;
  pick(white.su.uPlaced.value, i).set(x, y, 0);
}

function looksAtScreen({ camera, white }: Dream): boolean {
  ray.set(0, 0, -1).applyQuaternion(camera.quaternion);
  const k = (white.PLAY.z - camera.position.z) / ray.z;
  hit.copy(camera.position).addScaledVector(ray, k);
  const x = Math.abs(hit.x - white.PLAY.x);
  const y = Math.abs(hit.y - white.PLAY.y);
  return k > 0 && k < 4.5 && x < 1 && y < 0.9;
}

function drawPlay(d: Dream, dt: number): void {
  const { live, white, audio } = d;
  if (live.self > 0 || live.gap > (looksAtScreen(d) ? 4.2 : 9)) {
    live.self += dt;
    const q = playPath(Math.min(0.999, live.self / DRAWING));
    if (q) {
      white.draw(-q[0] * REACH, q[1] * REACH);
      audio.wax.rub(q[0] * REACH, q[1] * REACH, dt);
    } else {
      white.lift();
      audio.wax.lift();
    }
  }
  if (live.self <= DRAWING) return;
  audio.wax.lift();
  live.done = 0.0001;
}

export function closeDream(d: Dream, dt: number): void {
  const { live, white } = d;
  live.endT += dt;
  white.u.uShape.value = ramp(0.1, 2.6, live.endT);
  white.u.uInk.value = ramp(1, 7, live.endT);
  live.gap += dt;
  hangLight(d);
  const ready = live.placed === 4 && live.gap > 3 && !live.done;
  const call = ready ? 1 + 0.8 * ramp(5, 9, live.gap) : 0;
  white.iu.uShow.value = toward(white.iu.uShow.value, call, 1.5, dt);
  if (ready) drawPlay(d, dt);
  if (!live.done) return;
  const was = live.done;
  live.done += dt;
  W.uL.value = 1;
  runTv(d, was, dt);
}

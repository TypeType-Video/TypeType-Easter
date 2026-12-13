import * as THREE from "three";
import { tellHost } from "../core/host";
import { createAir } from "./air";
import { closeDream } from "./closing";
import type { Dream } from "./dream";
import { hearTable } from "./feast-talk";
import { G, ramp, toward } from "./glsl";
import { mixSound } from "./mix";
import { atSea } from "./mode";
import { LAKE } from "./nursery-size";
import { flyOrbs } from "./orb-flight";
import { showPlaces } from "./show";
import { leanIn } from "./tv-show";
import { DARK } from "./tv-time";
import { walkDream } from "./walk";

const REAL = new Set(["pool", "whirl"]);
const CARRIED = new Set(["whirl", "fall"]);
const FAST = new Set(["whirl", "fall", "tube"]);

const seat = new THREE.Vector3();
const table = new THREE.Matrix4();

function openDoor({ live, player, white, audio }: Dream): void {
  if (live.mode !== "room" || player.pos.z >= 2.5 || white.state.open) return;
  white.state.open = 1;
  audio.play("hinge-creak", 0.35, 0.9);
  audio.play("door-open", 0.6);
}

function moveHead(d: Dream, dt: number): void {
  const { live, player, haul, drain, pool, audio, camera, white } = d;
  const carried = CARRIED.has(live.mode);
  if (!carried) player.sway = haul.state.roll;
  live.kick = toward(Math.max(live.kick, drain.state.jolt), 0, 2.2, dt);
  drain.state.jolt = 0;
  player.low = haul.state.low;
  player.settle(dt);
  if (!carried) player.shake = toward(player.shake, 0, 2.5, dt);
  haul.update(dt, live.s, live.x, live.mode === "tube" && live.s < 40);
  if (live.mode === "tube") drain.settle(dt);
  const p = player.pos;
  const below = atSea(live.mode) && p.y + 1.62 < pool.level(p.x, p.z);
  live.under = toward(live.under, below ? 1 : 0, 1.8, dt);
  player.float = live.under;
  player.drift += dt;
  player.grip = (7 - 5.1 * live.under) * (player.high ? 0.4 : 1);
  audio.deep(live.under);
  player.camera(camera);
  if (live.mode === "end") leanIn(d, dt);
  const rush = FAST.has(live.mode) ? 25 * drain.state.speed : 0;
  camera.fov = 72 - 6 * live.under + 11 * live.kick + rush - white.state.lean;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

function floodPool({ live, player, nursery, pool }: Dream, dt: number): void {
  const m = live.mode;
  const real = pool.u.uReal;
  pool.u.uFoot.value.copy(player.pos);
  if (m === "nursery" || m === "sink") {
    const toLake = Math.max(0, LAKE.z0 - 0.2 - player.pos.z);
    const rise = m === "sink" ? Math.min(2.5, real.value + dt * 0.5) : ramp(0, 1.6, toLake) * 0.5;
    real.value = Math.max(real.value, rise);
    pool.u.uRipple.value = ramp(0, 0.6, toLake);
  }
  if (REAL.has(m)) {
    real.value = 4;
    pool.u.uRipple.value = 0.15;
  }
  pool.light.value =
    REAL.has(m) || m === "fall" ? 1 : Math.max(nursery.state.L, m === "sink" ? 0.8 : 0);
  pool.update(dt, player.pos, m === "pool");
}

function ripenApples({ live, tube, audio }: Dream, dt: number): void {
  if (!tube.field.group.visible) return;
  const thud = tube.field.ripen(dt, live.mode === "field");
  if (thud > 0.02) audio.step(Math.min(0.5, thud), 0, 0.5);
}

function dine(d: Dream, dt: number): void {
  const { live, player, feast, camera, audio } = d;
  if (!feast.group.visible) return;
  table.copy(feast.group.matrix).invert();
  seat.copy(camera.position).applyMatrix4(table);
  const before = { time: feast.state.time, spilt: feast.state.spilt };
  feast.update(dt, seat, live.mode === "feast" ? player.pos : null, audio.time("valse") / 0.62);
  if (live.mode === "feast") hearTable(d, before);
}

function stirWater({ live, player, camera, pool, water, audio }: Dream, dt: number): void {
  const m = live.mode;
  const eye = camera.position;
  const near = m === "nursery" ? player.pos.z < LAKE.z0 + 9 : atSea(m);
  live.sea = near || m === "fall" || (m === "tube" && water.state.wet > 0.003);
  const heard = water.update(dt, eye, player.pos, near, m === "pool");
  if (CARRIED.has(m)) water.state.wet = m === "fall" || eye.y > pool.level(eye.x, eye.z) ? 0.45 : 0;
  live.plunge += dt;
  if ((heard.plunge || heard.gush) && live.plunge > 0.9) {
    live.plunge = 0;
    if (heard.plunge) audio.plunge();
    else audio.gush();
  }
  if (heard.breath) audio.breath();
  if (heard.drip)
    audio.plop({
      size: 0.25,
      loud: 0.8 * Math.sqrt(heard.drip),
      pan: Math.random() - 0.5,
      deep: live.under > 0.5,
    });
}

export function createStep(d: Dream): (dt: number) => void {
  const { live, player, nursery, white, tube, audio, pool, camera, renderer, scene, water } = d;
  const breathe = createAir(d);
  return (dt) => {
    live.t += dt;
    G.uTime.value = live.t;
    openDoor(d);
    walkDream(d, dt);
    moveHead(d, dt);
    nursery.update(dt, player.pos, live.mode === "nursery", live.t);
    white.update(dt, live.t, player.pos);
    floodPool(d, dt);
    const inTube = live.mode === "tube";
    tube.update(dt, inTube ? live.s : 0, inTube, audio.time("papier-fond"));
    ripenApples(d, dt);
    dine(d, dt);
    if (live.mode === "end") closeDream(d, dt);
    stirWater(d, dt);
    const eye = camera.position;
    live.deep = atSea(live.mode) && eye.y < pool.level(eye.x, eye.z);
    flyOrbs(d, dt);
    breathe(dt);
    mixSound(d, dt);
    showPlaces(d);
    player.tap = false;
    if (live.done >= DARK + 1) {
      if (!live.over) tellHost("over");
      live.over = true;
      return;
    }
    renderer.render(scene, camera);
    water.draw(camera, live.sea);
  };
}

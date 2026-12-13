import { enterFeast, LEAF, wakeUp } from "./cross";
import type { Dream } from "./dream";
import { OUT } from "./feast-size";
import type { Mode } from "./mode";
import { LAKE } from "./nursery-size";
import { LOWER } from "./pool-size";
import { pushOut } from "./solids";
import { falling, lips, sinking, type Want, whirling, within } from "./stride-fall";
import { inField } from "./stride-field";
import { arcAt, DOOR_S, frame, LONG, reach, Z0 } from "./tube-size";
import { EDGE, SHIFT } from "./valley-size";

function around(x: number, half: number, free: number): number {
  return Math.abs(x) > half && free >= half ? x - Math.sign(x) * 2 * half : within(x, free);
}

type Stride = (d: Dream, want: Want) => number;

function onFloor(d: Dream, { dx, dz }: Want): number {
  const { live, player, white, nursery } = d;
  const p = player.pos;
  const ox = p.x;
  const oz = p.z;
  p.x += dx;
  p.z += dz;
  if (live.mode === "end") {
    pushOut(p, white.solidsWithTv());
    return Math.hypot(p.x - ox, p.z - oz);
  }
  if (p.z < 0.35) {
    if (p.z > -SHIFT && p.z < 0) p.x = within(p.x, EDGE - 0.6);
    pushOut(p, nursery.solids);
    pushOut(p, LEAF);
  }
  if (p.z > -1) pushOut(p, white.solids);
  if (white.state.swing < 0.75) p.z = Math.max(0.36, p.z);
  live.mode = p.z < -0.15 ? "nursery" : "room";
  const walked = Math.hypot(p.x - ox, p.z - oz);
  const overLake =
    Math.abs(p.x) < LAKE.x - 0.1 && p.z < LAKE.z0 - 1.5 && p.z > LAKE.z1 && live.mode === "nursery";
  if (overLake) {
    live.mode = "sink";
    live.sink = 0;
  }
  return walked;
}

function onPoolFloor({ live, player, pool, drain, water }: Dream, { dx, dz, dt }: Want): number {
  const p = player.pos;
  const ox = p.x;
  const oz = p.z;
  player.speed = 0.78;
  p.x += dx;
  p.z += dz;
  pushOut(p, pool.solids);
  const walked = Math.hypot(p.x - ox, p.z - oz);
  if (drain.scrape(dt, p, player.tap, live.t)) {
    live.mode = "whirl";
    live.kick = 1;
    water.breathe(lips.set(p.x, p.y + 1, p.z), 70, 3.4, 0.1);
  }
  return walked;
}

function inTube(d: Dream, { dx, dz, dt }: Want): number {
  const { live, player, tube, haul } = d;
  const p = player.pos;
  const os = live.s;
  const ox = live.x;
  const aheadS = live.s - dz + haul.state.v * dt;
  const aheadX = (live.x * arcAt(aheadS)) / arcAt(live.s) + dx;
  const m = reach(aheadS);
  const door = Math.abs(aheadS - DOOR_S) < 0.42 && aheadX < -m + 0.2 && tube.state.open > 0.6;
  const [s, x] = tube.bump(aheadS, aheadX);
  live.s = Math.max(0.3, s);
  live.x = door ? x : around(x, Math.PI * arcAt(live.s), m);
  if (door && live.x < tube.doorX + 0.35) {
    live.mode = "field";
    tube.field.turn.enter(live.x, Z0 - live.s);
    tube.field.turn.place(p, player.basis);
  } else if (live.s >= LONG) {
    enterFeast(d);
    return 0;
  } else if (door) {
    p.set(live.x, LOWER.y, Z0 - live.s);
    player.basis.identity();
  } else {
    const f = frame(live.s, live.x);
    p.copy(f.pos);
    player.basis.copy(f.basis);
  }
  return Math.hypot(live.s - os, live.x - ox);
}

function onTable(d: Dream, { dx, dz, dt }: Want): number {
  const p = d.player.pos;
  const ox = p.x;
  const oz = p.z;
  p.x += dx;
  p.z += dz;
  d.feast.keep(p);
  const swept = d.feast.carry(p, dt);
  if (swept > 0.2) {
    d.feast.keep(p);
    d.feast.carry(p, 0);
    if (d.player.shake < 0.2) d.player.knock(0.9, -1.1, 0.5);
    d.player.shake = Math.max(d.player.shake, swept);
  }
  const walked = Math.hypot(p.x - ox, p.z - oz);
  if (p.z < OUT || d.feast.state.blank >= 1) wakeUp(d);
  return walked;
}

export const STRIDES: Readonly<Record<Mode, Stride>> = {
  room: onFloor,
  nursery: onFloor,
  end: onFloor,
  sink: sinking,
  pool: onPoolFloor,
  whirl: whirling,
  fall: falling,
  tube: inTube,
  field: inField,
  feast: onTable,
};

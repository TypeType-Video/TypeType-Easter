import type { Dream } from "./dream";
import { DOOR_S, Z0 } from "./tube-size";
import { DOOR, HIGH, LINTEL } from "./white-size";

const PUSH = 2.55;
const PULL = 3.6;
const DEEP_PUSH = 1.9;
const DEEP_PULL = 1.6;
const SPRING = 90;
const DAMP = 16;
const HEAD = 1.75;
const STOOP = 0.9;
const CARRIED = new Set(["sink", "whirl", "fall"]);

const free = ({ live, player }: Dream): boolean =>
  !CARRIED.has(live.mode) && live.done === 0 && player.low < 0.05;

function room({ live, player, tube }: Dream): number {
  const p = player.pos;
  const inside = live.mode === "room" || live.mode === "end";
  const white = inside || live.mode === "nursery";
  const paper = live.mode === "tube" || live.mode === "field";
  const aligned = white
    ? Math.abs(p.x) < DOOR + 0.2
    : paper && Math.abs(Z0 - p.z - DOOR_S) < DOOR + 0.2;
  const away = white ? Math.abs(p.z) : Math.abs(p.x - tube.doorX + 0.2);
  const door = aligned ? LINTEL + Math.max(0, away - 0.35) * STOOP : 9;
  return Math.min(door, inside ? HIGH : 9) - HEAD;
}

export function hop(d: Dream, dt: number): number {
  const { live, player } = d;
  const deep = live.under > 0.5;
  player.asked = Math.max(0, player.asked - dt);
  if (player.asked > 0 && !player.high && free(d)) {
    player.asked = 0;
    player.high = true;
    player.rise = deep ? DEEP_PUSH : PUSH;
  }
  if (player.high) player.rise -= (deep ? DEEP_PULL : PULL) * dt;
  else player.rise -= (SPRING * player.hop + DAMP * player.rise) * dt;
  player.hop += player.rise * dt;
  const most = room(d);
  if (player.hop > most) {
    player.hop = most;
    player.rise = Math.min(0, player.rise);
  }
  if (!player.high || player.hop > 0) return 0;
  player.high = false;
  return CARRIED.has(live.mode) ? 0 : Math.min(1, -player.rise / PUSH);
}

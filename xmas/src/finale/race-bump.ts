import { indices } from "../core/range";
import { turnMood } from "./race-chief";
import { HALF } from "./race-hall";
import type { Racer } from "./race-racer";
import { spill } from "./race-spill";
import type { RaceWorld } from "./race-world";

const WIDE = 0.7;
const LONG = 1.1;
const CLOSING = 2;
const REST = 0.55;
const SPOIL = 0.35;
const LANE = HALF - 0.4;

function blow(w: RaceWorld, from: Racer, to: Racer, strength: number): void {
  const { player, rivals, chief, state, sfx, song } = w;
  const side = Math.sign(to.x - from.x) || (to.x > 0 ? -1 : 1);
  from.struckAt = state.time;
  to.struckAt = state.time;
  to.shove = side * (3 + 3.6 * strength);
  from.shove = -side * 1.1;
  to.v *= 1 - 0.14 * strength;
  to.wobble = Math.max(to.wobble, 0.2 + 0.25 * strength);
  const hear = Math.max(0, 1 - Math.abs(to.z - player.z) / 25);
  w.sparks.burst((from.x + to.x) / 2, 0.35, (from.z + to.z) / 2, side, to.v);
  sfx.hit(hear * Math.min(1, strength));
  sfx.crash(hear * 0.55 * strength);
  if (to === player) {
    state.jolt = side * Math.min(1.2, strength);
    song.choke("low");
  } else if (to === rivals[0]) {
    chief.pain = 1;
    chief.rage += 1;
    chief.cool = Math.max(chief.cool, 1.2);
    turnMood(chief, "ride");
    song.choke("high");
    if (hear > 0) sfx.oof(hear);
  } else if (strength > 0.55) spill(w, to, side);
  if (from !== player) return;
  state.jolt = -side * 0.35;
  from.gauge = Math.min(1, from.gauge + SPOIL);
}

function touch(w: RaceWorld, p: Racer, q: Racer, dt: number): void {
  const { state } = w;
  const side = p.x < q.x ? 1 : -1;
  const push = (WIDE - Math.abs(p.x - q.x)) / 2;
  const rested = state.time - Math.max(p.struckAt, q.struckAt) > REST;
  if (Math.abs(p.z - q.z) < LONG * 0.78) {
    const closing = (p.lat - q.lat) * side;
    p.x -= side * push;
    q.x += side * push;
    if (closing < CLOSING || !rested) return;
    const [from, to] = p.lat * side > -q.lat * side ? [p, q] : [q, p];
    blow(w, from, to, Math.min(1.25, 0.25 + closing / 6 + 0.35 * from.thrust));
    return;
  }
  const [behind, before] = p.z > q.z ? [p, q] : [q, p];
  if (behind.thrust > 0.5 && rested) blow(w, behind, before, before === w.rivals[0] ? 1 : 0.5);
  else behind.v = Math.min(behind.v, behind.v + (before.v - behind.v) * Math.min(1, dt * 6));
}

export function jostle(w: RaceWorld, dt: number): void {
  const { racers } = w;
  for (const a of indices(0, racers.length))
    for (const b of indices(a + 1, racers.length)) {
      const p = racers[a];
      const q = racers[b];
      if (!p || !q || p.out || q.out) continue;
      if (Math.abs(p.x - q.x) > WIDE || Math.abs(p.z - q.z) > LONG) continue;
      touch(w, p, q, dt);
    }
}

export function keepInside(w: RaceWorld, r: Racer): void {
  const { hall, player, rivals, chief, state, sfx, song } = w;
  if (Math.abs(r.x) <= LANE) return;
  const side = Math.sign(r.x);
  r.x = side * LANE;
  const speed = r.shove * side;
  if (speed > 1.6) {
    const hear = Math.max(0, 1 - Math.abs(r.z - player.z) / 25);
    r.v *= 0.8;
    r.wobble = Math.max(r.wobble, 0.45);
    w.sparks.burst(side * (HALF - 0.08), 0.5, r.z - 0.3, -side, r.v);
    hall.crumble(side, r.z - 0.6, 0);
    hall.crumble(side, r.z - 1, 0.05);
    sfx.thud(hear);
    sfx.crash(hear * 0.7);
    if (r === player) state.jolt = -side;
    if (r === rivals[0]) {
      chief.pain = 1;
      turnMood(chief, "dazed");
      song.choke("high");
      if (hear > 0) sfx.oof(hear);
    }
  }
  r.shove = -r.shove * 0.2;
}

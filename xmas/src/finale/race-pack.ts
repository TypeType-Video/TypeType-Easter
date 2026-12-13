import { jostle, keepInside } from "./race-bump";
import { chiefPlan } from "./race-chief";
import { COLS, FINISH, HALF, ROWS, TILE } from "./race-hall";
import type { Hazard } from "./race-hazards";
import { drive, type Racer, rivalPlan } from "./race-racer";
import { LOOSE_RUN, type RaceWorld } from "./race-world";

const DRIFT = 0.6;
const GLOAT = 9;
const waking: Hazard[] = [];
const zs: number[] = [];

export function zsOf(racers: readonly Racer[]): readonly number[] {
  zs.length = 0;
  for (const r of racers) zs.push(r.z);
  return zs;
}

export function wakeDoors(w: RaceWorld, dt: number): void {
  const { hazards, racers, player, sfx } = w;
  waking.length = 0;
  for (const h of hazards.list) if (h.t < 0) waking.push(h);
  hazards.update(dt, zsOf(racers));
  for (const h of waking) {
    const near = 1 - Math.abs(player.z - h.z) / 30;
    if (h.t < 0 || near <= 0) continue;
    sfx.door(near);
  }
}

function onLoose(w: RaceWorld, r: Racer): boolean {
  const row = Math.floor((-FINISH - r.z) / TILE);
  const col = Math.min(COLS - 1, Math.max(0, Math.floor((r.x + HALF) / TILE)));
  return row >= 0 && row < ROWS && w.hall.tiles.loose(row * COLS + col);
}

function park(w: RaceWorld, r: Racer, i: number, dt: number): void {
  const stop = -FINISH - (i === 0 ? GLOAT : 3 + i * 2.2);
  r.v = Math.max(0, r.v - 18 * dt);
  if (r.z < stop) r.z = stop;
  drive(r, dt, 0, 0, false, w.hazards, w.hit);
  if (i !== 0) return;
  w.chief.first = true;
  if (!onLoose(w, r)) return;
  w.acting.drop = Math.min(22, w.acting.drop + 18 * dt);
  r.y -= w.acting.drop * dt;
}

export function movePack(w: RaceWorld, dt: number): void {
  const { rivals, racers, player, hazards, props, bend, state } = w;
  rivals.forEach((r, i) => {
    if (!state.started || r.out) {
      r.z -= r.v * dt * (r.out ? 1 : 0);
      return;
    }
    if (state.falling > 0 && i === 0) return;
    if (r.done >= 0 && !(i === 0 && state.won && !w.chief.first)) {
      park(w, r, i, dt);
      return;
    }
    const plan =
      i === 0 ? chiefPlan(w, r, dt) : rivalPlan(r, player, hazards, props.ahead(r.z, r.z - 16), i);
    drive(r, dt, plan.steer, plan.speed, plan.boost, hazards, null);
    if (state.won) r.z = Math.max(r.z, -FINISH - LOOSE_RUN + 2);
  });
  jostle(w, dt);
  for (const r of racers) {
    if (r.out) continue;
    r.x += bend.path.curvature(-r.z) * r.v * DRIFT * dt;
    keepInside(w, r);
    if (r.done < 0 && r.z <= -FINISH) {
      r.done = state.time;
      state.finished.push(r);
      if (r === player) state.won = true;
    }
  }
}

import * as THREE from "three";
import { indices } from "../core/range";
import { explosive } from "./race-flung";
import { zsOf } from "./race-pack";
import type { Racer } from "./race-racer";
import type { RaceWorld } from "./race-world";
import type { Sfx } from "./sfx";

const thrown = new THREE.Vector3();
const spots: [number, number, number][] = [];

function spotsOf(racers: readonly Racer[]): readonly (readonly [number, number, number])[] {
  racers.forEach((r, i) => {
    const spot = spots[i] ?? [0, 0, 0];
    spot[0] = r.x;
    spot[1] = r.z;
    spot[2] = r.v;
    spots[i] = spot;
  });
  spots.length = racers.length;
  return spots;
}

function sound(sfx: Sfx, kind: string, level: number): void {
  if (/trolley|stretcher|linen|drip|seat|tool/.test(kind)) sfx.crash(level);
  else if (/box|files|sign|pillow/.test(kind)) sfx.box(level);
  else sfx.thud(level);
}

export function collide(w: RaceWorld, dt: number): void {
  const { physics, racers, was, bodies, chairOf, player, props, crowd, state, sfx } = w;
  const contacts = physics.step(dt, (k) => {
    racers.forEach((r, i) => {
      const from = was[i];
      if (from)
        bodies[i]?.setNextKinematicTranslation({
          x: from.x + (r.x - from.x) * k,
          y: r.out ? -20 : r.y,
          z: from.z + (r.z - from.z) * k,
        });
    });
  });
  racers.forEach((r, i) => {
    was[i]?.set(r.x, r.y, r.z);
  });
  for (const c of contacts)
    for (const turn of indices(0, 2)) {
      const mine = turn === 0 ? c.a : c.b;
      const other = turn === 0 ? c.b : c.a;
      const r = chairOf.get(mine);
      const hear = r ? Math.max(0, 1 - Math.abs(r.z - player.z) / 25) : 0;
      const prop = props.of(other);
      if (r && prop && explosive(prop)) w.blast.explode(w, prop);
      else if (r && prop && state.time - prop.struck > 0.5) {
        prop.struck = state.time;
        props.kick(prop, r.v);
        r.v *= 1 - Math.min(0.5, prop.mass / 90);
        if (prop.mass > 15) r.wobble = Math.max(r.wobble, 0.3);
        if (hear > 0) sound(sfx, prop.kind, hear);
        if (prop.flung && r === player) {
          prop.flung = false;
          r.v *= 0.78;
          r.wobble = Math.max(r.wobble, 0.45);
          state.jolt = Math.random() < 0.5 ? -0.7 : 0.7;
          w.song.choke("low");
        }
      } else if (r && crowd.has(other)) {
        crowd.hit(other, thrown.set((Math.random() - 0.5) * 3, 3 + r.v * 0.16, -r.v * 0.85));
        r.v *= 0.94;
        if (hear > 0) {
          sfx.hit(hear);
          sfx.oof(hear);
        }
      } else if (props.of(mine) && crowd.has(other)) {
        const v = props.of(mine)?.body.linvel();
        if (v && Math.hypot(v.x, v.y, v.z) > 3)
          crowd.hit(other, thrown.set(v.x * 0.7, 2.5, v.z * 0.7));
      }
    }
  props.update(player.z, zsOf(racers), (p) => w.blast.explode(w, p));
  crowd.update(dt, state.time, spotsOf(racers));
}

import * as THREE from "three";
import { range } from "../core/range";
import type { Person } from "../ending/staff";
import type { FightWorld } from "./fight-world";
import type { Wreck } from "./fight-wreck";
import { flail, IMPACT, layOut } from "./sprawl";

const READY = 0.35;

export type Landing = { crash(w: FightWorld): void; ready(w: FightWorld): boolean };

const hips = new THREE.Vector3();
const facing = new THREE.Quaternion();
const throws = [
  { v: new THREE.Vector3(0.25, 5.8, -0.2), spin: new THREE.Vector3(1.5, 1, 3) },
  { v: new THREE.Vector3(-0.2, 4.9, -0.3), spin: new THREE.Vector3(-2, -1.5, -3) },
];

export function createLanding(people: readonly Person[], wreck: Wreck): Landing {
  const state = { up: -1 };
  return {
    crash(w) {
      const { bodies, limbs, faces, room, fx, sfx } = w;
      state.up = -1;
      people.forEach((person, i) => {
        const x = IMPACT.bodies[i] ?? 0;
        const holder = bodies[i]?.holder;
        const push = throws[i];
        if (!holder || !push) return;
        person.root.position.set(0, 0, 0);
        person.root.rotation.set(0, 0, 0);
        flail(person, holder, hips.set(x, IMPACT.hips, 0), layOut(i, 0, facing), i * 0.9);
        limbs.knock(i, push.v, push.spin, false);
        faces[i]?.hurt(1);
        for (const k of range(0, 12)) {
          const way = (k / 12) * Math.PI * 2;
          const far = 0.3 + 0.12 * (k % 4) * 2;
          room.crumble(x + Math.cos(way) * far * 1.6, 0.2 + Math.sin(way) * far, 0.02 * (k % 4));
        }
        fx.blow(hips, i === 0 ? -1 : 1, 1, false);
      });
      fx.slam();
      wreck.smash();
      room.cheer(1);
      sfx.rumble(1);
      sfx.crash(1);
      sfx.thud(1);
      sfx.oof(1);
      sfx.oof(0.8);
    },
    ready({ limbs, live }) {
      if (state.up < 0 && live.clock > 0.5 && !limbs.busy(0) && !limbs.busy(1))
        state.up = live.clock;
      live.up = state.up;
      return state.up >= 0 && live.clock - state.up > READY;
    },
  };
}

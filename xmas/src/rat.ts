import * as THREE from "three";
import { clamp } from "./core/ease";
import type { Random } from "./core/random";
import { createRatDraw } from "./rat-draw";
import type { Leg, Rat, RatContext } from "./rat-kind";
import { createRatMind } from "./rat-mind";
import { body, type Surface } from "./surface";
import { trail } from "./trail";

const RATS = 2;

export type Rats = { update(dt: number, ctx: RatContext): void };

function newLeg(front: boolean, side: number, trot: number, bound: number): Leg {
  return {
    front,
    side,
    trot,
    bound,
    planted: new THREE.Vector3(),
    from: new THREE.Vector3(),
    step: -1,
    swinging: false,
  };
}

export function createRats(group: THREE.Group, surface: Surface, random: Random): Rats {
  const look = createRatDraw(group, RATS);
  const list: Rat[] = Array.from({ length: RATS }, () => ({
    ...body(0, 0, 0),
    trail: trail(110),
    live: false,
    dir: 1,
    lane: 0,
    mode: "run",
    timer: 0,
    speed: 0,
    goal: 0,
    cycle: 0,
    yaw: 0,
    yawGoal: 0,
    nextLook: 0,
    rear: 0,
    rearing: 0,
    whisk: random() * 9,
    met: false,
    shy: false,
    legs: [
      newLeg(true, 1, 0, 0),
      newLeg(true, -1, 0.5, 0.08),
      newLeg(false, 1, 0.5, 0.5),
      newLeg(false, -1, 0, 0.58),
    ],
  }));
  const state = { next: 7 + random() * 6 };
  const mind = createRatMind(surface, random);

  return {
    update(dt, ctx) {
      state.next -= dt;
      const free = list.find((r) => !r.live);
      if (state.next <= 0 && free) {
        state.next = 12 + random() * 16;
        mind.spawn(free, ctx);
        if (random() < 0.3) state.next = 0.6 + random() * 0.8;
      }
      look.begin();
      list.forEach((r, id) => {
        if (!r.live) return;
        mind.think(r, ctx, dt);
        mind.steer(r, ctx, dt);
        ctx.ears?.scurry(id, r.live ? r.position : null, clamp(r.speed / 1.4, 0, 1));
        if (r.live) look.draw(r, dt);
      });
      look.end();
    },
  };
}

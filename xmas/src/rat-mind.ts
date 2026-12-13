import * as THREE from "three";
import { clamp, wrapAngle } from "./core/ease";
import type { Random } from "./core/random";
import { indices } from "./core/range";
import type { Rat, RatContext } from "./rat-kind";
import { move, type Surface } from "./surface";
import { lay } from "./trail";

const TURN = 7;

export type RatMind = {
  spawn(r: Rat, ctx: RatContext): void;
  think(r: Rat, ctx: RatContext, dt: number): void;
  steer(r: Rat, ctx: RatContext, dt: number): void;
};

export function createRatMind(surface: Surface, random: Random): RatMind {
  const metres = surface.step;
  const toward = new THREE.Vector3();

  function spawn(r: Rat, ctx: RatContext): void {
    const fromAhead = random() < 0.65;
    r.live = true;
    r.dir = fromAhead ? -1 : 1;
    r.v = clamp(ctx.vp - (r.dir * (fromAhead ? 7 : 4.5)) / metres, surface.first, surface.last);
    r.lane = surface.sides * (0.5 + 0.15 * ctx.playerSide);
    r.u = r.lane;
    r.heading = Math.atan2(r.dir, 0);
    r.mode = "run";
    r.timer = 0.4 + random() * 0.8;
    r.speed = r.goal = 0.6;
    r.met = false;
    r.shy = random() < 0.6;
    r.rear = r.rearing = 0;
    const heading = r.heading;
    r.heading = heading + Math.PI;
    for (const _ of indices(0, 40)) move(surface, r, 0.01);
    r.heading = heading;
    r.trail.points.length = r.trail.normals.length = 0;
    for (const _ of indices(0, 40)) {
      move(surface, r, 0.01);
      lay(r.trail, r.position, r.normal, 0.004);
    }
    for (const leg of r.legs) leg.step = -2;
  }

  function lit(r: Rat, ctx: RatContext): boolean {
    toward.subVectors(r.position, ctx.camera);
    const d = toward.length();
    return d < 2.2 && toward.dot(ctx.look) / d > 0.85;
  }

  function think(r: Rat, ctx: RatContext, dt: number): void {
    const gap = (r.v - ctx.vp) * metres;
    const coming = gap * r.dir < 0;
    if (!r.met && coming && Math.abs(gap) < 1.5) {
      r.met = true;
      r.mode = "freeze";
      r.timer = 0.6 + random() * 0.9;
      r.goal = 0;
      ctx.ears?.squeak(r.position);
      ctx.fear?.(0.6);
      return;
    }
    r.timer -= dt;
    if (r.mode === "pause" && lit(r, ctx) && random() < dt * 4) r.timer = 0;
    if (r.timer > 0) return;
    if (r.mode === "freeze") {
      if (r.shy) r.dir = -r.dir;
      r.mode = "run";
      r.timer = 0.8 + random() * 0.6;
      r.goal = 1.5 + random() * 0.3;
      return;
    }
    if (r.mode === "run" && random() < 0.7) {
      r.mode = "pause";
      r.timer = 0.4 + random() * 1.4;
      r.goal = 0;
      r.rearing = random() < 0.25 ? r.timer * 0.7 : 0;
      return;
    }
    r.mode = "run";
    r.timer = 0.25 + random() * 0.8;
    r.goal = random() < 0.4 ? 0.45 + random() * 0.3 : 0.9 + random() * 0.6;
  }

  function steer(r: Rat, ctx: RatContext, dt: number): void {
    r.speed += (r.goal - r.speed) * (1 - Math.exp(-(r.goal > r.speed ? 14 : 22) * dt));
    if (r.speed < 0.02) r.speed = r.goal === 0 ? 0 : r.speed;
    if (r.speed > 0) {
      const crowded =
        ctx.avoid.some((p) => p.distanceTo(r.position) < 0.4) ||
        Math.hypot(r.position.x - ctx.camera.x, r.position.z - ctx.camera.z) < 0.5;
      const lane = crowded
        ? surface.sides * (0.5 + 0.21 * Math.sign(r.lane - surface.sides / 2 || 1))
        : r.lane;
      const target = Math.atan2(r.dir, (lane - r.u) * 0.3 + Math.sin(r.cycle * 0.9) * 0.08);
      const delta = wrapAngle(target - r.heading);
      r.heading += clamp(delta, -TURN * dt, TURN * dt);
      const slow = Math.abs(delta) > 1 ? 0.35 : 1;
      move(surface, r, r.speed * slow * dt);
      lay(r.trail, r.position, r.normal, 0.004);
      r.cycle += (r.speed * slow * dt) / (0.07 + 0.05 * r.speed);
    } else move(surface, r, 0);
    r.whisk += dt;
    if (r.mode === "pause") {
      r.nextLook -= dt;
      if (r.nextLook <= 0) {
        r.nextLook = 0.15 + random() * 0.35;
        r.yawGoal = (random() - 0.5) * 1.3;
      }
    } else r.yawGoal = 0;
    r.yaw += (r.yawGoal - r.yaw) * (1 - Math.exp(-(r.mode === "pause" ? 16 : 8) * dt));
    const rise = r.mode === "pause" && r.rearing > 0 && r.timer > 0.2 ? 1 : 0;
    r.rear += (rise - r.rear) * (1 - Math.exp(-7 * dt));
    if (
      (r.v - ctx.vp) * r.dir * metres > 6 ||
      r.v <= surface.first + 0.5 ||
      r.v >= surface.last - 0.5
    )
      r.live = false;
  }

  return { spawn, think, steer };
}

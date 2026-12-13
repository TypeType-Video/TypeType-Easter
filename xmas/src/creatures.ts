import * as THREE from "three";
import type { Hearing } from "./burrow-audio";
import type { Random } from "./core/random";
import { type Centipede, createCreatureDraw, type Roach } from "./creature-draw";
import { createPlacement } from "./creature-place";
import { createRats } from "./rat";
import type { RatContext, RatSenses } from "./rat-kind";
import { type Body, body, move, type Surface } from "./surface";
import { lay, trail } from "./trail";

const ROACHES = 18;
const CENTIPEDES = 2;

export type Creatures = {
  hear(hearing: Hearing): void;
  scare(react: (amount: number) => void): void;
  update(
    dt: number,
    camera: THREE.Camera,
    playerX: number,
    centerX: number,
    active: boolean,
    avoid: readonly THREE.Vector3[],
  ): void;
};

export function createCreatures(
  scene: THREE.Object3D,
  surface: Surface,
  random: Random,
): Creatures {
  const group = new THREE.Group();
  group.visible = true;
  scene.add(group);
  const draw = createCreatureDraw(group, ROACHES, CENTIPEDES);
  const rats = createRats(group, surface, random);

  const metres = surface.step;
  const place = createPlacement(surface, random);
  const roaches: Roach[] = Array.from({ length: ROACHES }, () => ({
    ...body(0, 0, 0),
    rest: 0,
    dash: 0,
    speed: 0,
    twitch: random() * 9,
  }));
  const centipedes: Centipede[] = Array.from({ length: CENTIPEDES }, () => ({
    ...body(0, 0, 0),
    trail: trail(140),
    burst: 0,
    wave: random() * 9,
    speed: 0.13,
  }));
  const state: RatSenses & { started: boolean } = { started: false, ears: null, fear: null };
  const near = (b: Body, reach: number): number =>
    Math.max(0, 1 - b.position.distanceTo(camera) / reach);

  const camera = new THREE.Vector3();
  const look = new THREE.Vector3();
  const toward = new THREE.Vector3();
  const lit = (b: Body, reach: number): number => {
    toward.subVectors(b.position, camera);
    const distance = toward.length();
    if (distance < 0.4) return 2;
    return distance < reach && toward.dot(look) / distance > 0.8 ? 1 : 0;
  };
  const touching = (b: Body, points: readonly THREE.Vector3[]): boolean =>
    points.some((p) => p.distanceToSquared(b.position) < 0.06) ||
    Math.hypot(b.position.x - camera.x, b.position.z - camera.z) < 0.3;
  const away = (b: Body, vp: number): number =>
    Math.atan2(b.v >= vp ? 1 : -1, (random() - 0.5) * 1.6);

  const ratView: RatContext = {
    vp: 0,
    camera,
    look,
    playerSide: 1,
    ears: null,
    fear: null,
    avoid: [],
  };

  return {
    hear(hearing) {
      state.ears = hearing;
    },
    scare(react) {
      state.fear = react;
    },
    update(dt, view, playerX, centerX, active, avoid) {
      group.visible = active;
      if (!active) return;
      view.getWorldPosition(camera);
      view.getWorldDirection(look);
      const vp = surface.ringOf(camera.z);
      const time = performance.now() / 1000;
      if (!state.started) {
        state.started = true;
        for (const r of roaches) place.roach(r, vp);
        for (const c of centipedes) place.centipede(c, vp);
      }

      for (const r of roaches) {
        if (Math.abs(r.v - vp) * metres > 8) place.roach(r, vp);
        const seen = touching(r, avoid) ? 2 : lit(r, 2.6);
        if (seen > 0 && r.rest > 0 && (seen === 2 || random() < dt * 3)) {
          r.rest = 0;
          r.dash = 0.6 + random() * 0.9;
          r.speed = 0.55 + random() * 0.35;
          r.heading = away(r, vp);
          if (near(r, 2.5) > 0) state.ears?.skitter(r.position, near(r, 2.5), false);
          if (near(r, 2.5) > 0.8) state.fear?.(0.35);
        }
        if (r.rest > 0) {
          r.rest -= dt;
          if (r.rest <= 0) {
            r.dash = 0.2 + random() * 1.2;
            r.speed = 0.2 + random() * 0.45;
            r.heading += (random() - 0.5) * 2.4;
            if (near(r, 1.8) > 0) state.ears?.skitter(r.position, 0.6 * near(r, 1.8), false);
          }
          move(surface, r, 0);
        } else {
          r.heading += (random() - 0.5) * 7 * dt;
          move(surface, r, r.speed * dt);
          r.dash -= dt;
          if (r.dash <= 0) r.rest = 0.4 + random() * 4;
        }
      }
      draw.roaches(roaches, time);

      for (const c of centipedes) {
        if (Math.abs(c.v - vp) * metres > 9) place.centipede(c, vp);
        if (touching(c, avoid) && c.burst <= 0.2) c.heading = away(c, vp);
        if (c.burst <= 0 && (touching(c, avoid) || (lit(c, 1.8) > 0 && random() < dt * 1.5))) {
          c.burst = 0.5 + random() * 0.7;
          state.ears?.skitter(c.position, Math.max(0.3, near(c, 2.5)), true);
        }
        c.burst -= dt;
        c.wave += dt;
        const target = c.burst > 0 ? 0.5 : 0.11 + 0.06 * Math.sin(c.wave * 0.7);
        c.speed += (target - c.speed) * (1 - Math.exp(-5 * dt));
        const floor = Math.abs(c.u - surface.sides / 2) < surface.sides * 0.12;
        c.heading +=
          (Math.sin(c.wave * 2.3) * 1.4 +
            (floor ? Math.sign(c.u - surface.sides / 2 || 1) * 2.5 : 0) +
            (random() - 0.5) * 2) *
          dt;
        move(surface, c, c.speed * dt);
        lay(c.trail, c.position, c.normal, 0.004);
      }
      draw.centipedes(centipedes);

      ratView.vp = vp;
      ratView.playerSide = Math.sign(playerX - centerX || 1);
      ratView.ears = state.ears;
      ratView.fear = state.fear;
      ratView.avoid = avoid;
      rats.update(dt, ratView);
    },
  };
}

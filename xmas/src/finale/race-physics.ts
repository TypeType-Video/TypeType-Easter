import RAPIER from "@dimforge/rapier3d-compat";
import { indices } from "../core/range";
import { FINISH, HALF } from "./race-hall";

const STEP = 1 / 120;
const MOST_STEPS = 6;
const HIGH = 3;

export const STATIC = 1;
export const PROP = 2;
export const CHAIR = 4;
export const LIMP = 8;
export const WALKER = 16;
export function groups(member: number, touches: number): number {
  return (member << 16) | touches;
}

type Contact = { readonly a: number; readonly b: number };

export type RacePhysics = {
  readonly world: RAPIER.World;
  chair(): RAPIER.RigidBody;
  step(dt: number, move: (k: number) => void): readonly Contact[];
  free(): void;
};

export function createRacePhysics(): RacePhysics {
  const world = new RAPIER.World({ x: 0, y: -11, z: 0 });
  world.timestep = STEP;
  const queue = new RAPIER.EventQueue(true);
  const length = FINISH + 80;
  const fixed = (hx: number, hy: number, hz: number, x: number, y: number, z: number): void => {
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(hx, hy, hz)
        .setTranslation(x, y, z)
        .setFriction(0.6)
        .setCollisionGroups(groups(STATIC, PROP | LIMP)),
    );
  };
  const mid = 20 - length / 2;
  fixed(HALF + 1, 0.5, length / 2, 0, -0.5, mid);
  fixed(0.5, HIGH, length / 2, -HALF - 0.5, HIGH, mid);
  fixed(0.5, HIGH, length / 2, HALF + 0.5, HIGH, mid);
  fixed(HALF + 1, 0.5, length / 2, 0, HIGH + 0.5, mid);
  const state = { owed: 0 };
  const started: Contact[] = [];
  return {
    world,
    free() {
      queue.free();
      world.free();
    },
    chair() {
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(0.34, 0.62, 0.5)
          .setTranslation(0, 0.62, 0)
          .setCollisionGroups(groups(CHAIR, PROP | LIMP | WALKER))
          .setActiveCollisionTypes(
            RAPIER.ActiveCollisionTypes.DEFAULT | RAPIER.ActiveCollisionTypes.KINEMATIC_KINEMATIC,
          )
          .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),
        body,
      );
      return body;
    },
    step(dt, move) {
      started.length = 0;
      state.owed = Math.min(state.owed + dt, STEP * MOST_STEPS);
      const steps = Math.floor(state.owed / STEP);
      for (const s of indices(0, steps)) {
        move((s + 1) / steps);
        world.step(queue);
        queue.drainCollisionEvents((a, b, began) => {
          if (began) started.push({ a, b });
        });
      }
      state.owed -= steps * STEP;
      return started;
    },
  };
}

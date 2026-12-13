import RAPIER from "@dimforge/rapier3d-compat";
import type * as THREE from "three";
import { groups, HUNG } from "../human/human-parts";

const MASS = 0.14;
const DRAG = 0.85;
const TWIST = 3;
const BOUNCE = 0.42;
const SPIN = 0.0004;
const HEARD = 0.25;
const GRAVITY = 9.81;
const HIGHEST = 1.4;

type Knock = { readonly hard: boolean; readonly speed: number };

export type Pendulum = {
  readonly turn: RAPIER.Rotation;
  push(along: THREE.Vector3, share: number): void;
  hold(): void;
  speed(): number;
  knock(): Knock | null;
};

export function createPendulum(
  world: RAPIER.World,
  hook: THREE.Vector3,
  length: number,
  radius: number,
): Pendulum {
  const anchor = world.createRigidBody(
    RAPIER.RigidBodyDesc.fixed().setTranslation(hook.x, hook.y, hook.z),
  );
  const rod = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(hook.x, hook.y, hook.z)
      .setLinearDamping(DRAG)
      .setAngularDamping(TWIST)
      .setCcdEnabled(true)
      .setCanSleep(false)
      .setAdditionalMassProperties(
        0,
        { x: 0, y: 0, z: 0 },
        { x: SPIN, y: SPIN, z: SPIN },
        { x: 0, y: 0, z: 0, w: 1 },
      ),
  );
  const ball = world.createCollider(
    RAPIER.ColliderDesc.ball(radius)
      .setTranslation(0, -length, 0)
      .setMass(MASS)
      .setFriction(0)
      .setRestitution(BOUNCE)
      .setCollisionGroups(groups(HUNG, 0xffff)),
    rod,
  );
  const origin = { x: 0, y: 0, z: 0 };
  world.createImpulseJoint(RAPIER.JointData.spherical(origin, origin), anchor, rod, true);
  const most = Math.sqrt(2 * GRAVITY * length * (1 - Math.cos(HIGHEST)));
  const state = { touching: false, before: 0 };
  const speed = (): number => {
    const w = rod.angvel();
    return Math.hypot(w.x, w.z) * length;
  };
  return {
    get turn() {
      return rod.rotation();
    },
    hold() {
      const w = rod.angvel();
      const fast = speed() / most;
      const r = rod.rotation();
      const drop = 1 - 2 * (r.x * r.x + r.z * r.z);
      const at = ball.translation();
      const rising = w.z * (at.x - hook.x) - w.x * (at.z - hook.z) > 0;
      const keep = drop < Math.cos(HIGHEST) && rising ? -0.3 : fast > 1 ? 1 / fast : 1;
      if (keep < 1) rod.setAngvel({ x: w.x * keep, y: w.y, z: w.z * keep }, true);
    },
    push(along, share) {
      const at = ball.translation();
      const fast = most * share;
      rod.applyImpulseAtPoint(
        { x: along.x * fast * MASS, y: along.y * fast * MASS, z: along.z * fast * MASS },
        at,
        true,
      );
    },
    speed,
    knock() {
      const met = { any: false, hard: false };
      world.contactPairsWith(ball, (other) => {
        world.contactPair(ball, other, (manifold) => {
          if (manifold.numContacts() === 0) return;
          met.any = true;
          met.hard = met.hard || other.parent()?.isDynamic() !== true;
        });
      });
      const fresh = met.any && !state.touching;
      state.touching = met.any;
      const was = Math.max(state.before, speed());
      state.before = speed();
      return fresh && was > HEARD ? { hard: met.hard, speed: was } : null;
    },
  };
}

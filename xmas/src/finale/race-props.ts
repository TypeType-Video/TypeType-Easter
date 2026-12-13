import type RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { createFlung, type Flung } from "./race-flung";
import { FINISH, HALF } from "./race-hall";
import { CHAIR, LIMP, PROP, STATIC, WALKER } from "./race-physics";
import { homeProp, spawnProp, syncProp } from "./race-prop-body";
import type { Kind } from "./race-prop-models";
import { bay, type Spot } from "./race-prop-spots";

export type Prop = {
  readonly kind: Kind;
  readonly mass: number;
  readonly body: RAPIER.RigidBody;
  readonly mesh: THREE.Object3D;
  readonly home: {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly yaw: number;
  };
  struck: number;
  flung: boolean;
};

export type Props = Flung & {
  readonly group: THREE.Group;
  readonly list: readonly Prop[];
  of(collider: number): Prop | undefined;
  update(z: number, racers: readonly number[], blow: (p: Prop) => void): void;
  kick(p: Prop, speed: number): void;
  ahead(from: number, to: number): readonly Prop[];
  reset(): void;
};

const SHOW_AHEAD = 130;
const SHOW_BEHIND = 12;
const TIP = 13;
const ON_TOP = 0.9;

export function createProps(world: RAPIER.World): Props {
  const group = new THREE.Group();
  const list: Prop[] = [];
  const byCollider = new Map<number, Prop>();
  const state = { seed: 11 };
  const rnd = (): number => {
    state.seed = (state.seed * 16807) % 2147483647;
    return state.seed / 2147483647;
  };
  const spots: Spot[] = [];
  for (const walk = { z: -32 }; walk.z > -FINISH + 25; walk.z -= 17 + rnd() * 11) {
    const { z } = walk;
    const side = rnd() < 0.5 ? -1 : 1;
    spots.push(...bay(Math.floor(rnd() * 7.5), side, z, rnd));
    if (rnd() < 0.2) spots.push(...bay(rnd() < 0.5 ? 4 : 2, -side, z - 4, rnd));
  }
  for (const [kind, x, y, z, yaw] of spots) {
    const prop = spawnProp(
      world,
      kind,
      x,
      y,
      z,
      yaw,
      STATIC | PROP | CHAIR | LIMP | WALKER,
      byCollider,
    );
    group.add(prop.mesh);
    list.push(prop);
  }
  const tipped = new Set<Prop>();
  const stirred = new Set<Prop>();
  const wakeAbove = (p: Prop): void => {
    for (const q of list) {
      if (
        q !== p &&
        q.home.y > p.home.y &&
        q.body.isSleeping() &&
        Math.hypot(q.home.x - p.home.x, q.home.z - p.home.z) < ON_TOP
      )
        q.body.wakeUp();
    }
  };
  const v = new THREE.Vector3();
  const flung = createFlung(world, group, byCollider);
  return {
    spare: flung.spare,
    hold: flung.hold,
    toss: flung.toss,
    vanish: flung.vanish,
    group,
    list,
    of: (collider) => byCollider.get(collider),
    update(z, racers, blow) {
      flung.update(z, blow);
      for (const p of list) {
        const near = p.home.z < z + SHOW_BEHIND && p.home.z > z - SHOW_AHEAD;
        p.mesh.visible = near || !p.body.isSleeping();
        if (!p.mesh.visible) continue;
        if (
          p.kind === "drip" &&
          !tipped.has(p) &&
          racers.some((r) => r > p.home.z && r - p.home.z < TIP)
        ) {
          tipped.add(p);
          p.body.applyTorqueImpulse({ x: 0, y: 0, z: Math.sign(p.home.x) * 3.2 }, true);
        }
        if (!stirred.has(p) && !p.body.isSleeping()) {
          stirred.add(p);
          wakeAbove(p);
        }
        syncProp(p);
      }
    },
    kick(p, speed) {
      const light = p.mass < 3 ? 1.6 : 1;
      const side = p.body.translation().x >= 0 ? 1 : -1;
      v.set(
        side * (0.6 + Math.random() * 0.9),
        Math.min(1.6, 0.5 + speed * 0.03) * light,
        -speed * 0.12,
      ).multiplyScalar(p.mass);
      p.body.applyImpulse(v, true);
      v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(
        p.mass * 0.35 * light,
      );
      p.body.applyTorqueImpulse(v, true);
    },
    ahead(from, to) {
      return list.filter(
        (p) =>
          p.mass >= 4 &&
          p.kind !== "drip" &&
          p.home.z < from &&
          p.home.z > to &&
          Math.abs(p.body.translation().x) < HALF - 0.2 &&
          p.body.translation().y < 0.5,
      );
    },
    reset() {
      tipped.clear();
      stirred.clear();
      for (const p of list) homeProp(p);
      flung.reset();
    },
  };
}

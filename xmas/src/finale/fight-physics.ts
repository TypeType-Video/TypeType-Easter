import RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { bake } from "../core/bake";
import type { Person } from "../ending/staff";
import { groups, LIMP, PROP, STATIC } from "./race-physics";
import { homeProp, spawnProp, syncProp } from "./race-prop-body";
import type { Prop } from "./race-props";
import { FLOOR_COLS, FLOOR_TILE, ROOM } from "./roof-set";
import { createStaffRagdoll, type Give, type StaffRagdoll } from "./staff-ragdoll";

const STEP = 1 / 120;
const DEEP = 5;
const HIGH = 4.2;
const LIVELY: Give = { bounce: 0.55, drag: 0.02, turnDrag: 0.25 };
const WALLS = 0.85;
const FLOOR_BOUNCE = 0.45;

export type Loose = {
  throw(at: THREE.Vector3, q: THREE.Quaternion, v: THREE.Vector3, spin: THREE.Vector3): void;
};

export type FightPhysics = {
  readonly group: THREE.Group;
  limp(person: Person, velocity: THREE.Vector3, spin: THREE.Vector3): StaffRagdoll;
  loose(mesh: THREE.Object3D, half: readonly [number, number, number], mass: number): Loose;
  sink(c: number): void;
  step(dt: number): void;
  reset(): void;
  free(): void;
};

export function createFightPhysics(): FightPhysics {
  const world = new RAPIER.World({ x: 0, y: -12, z: 0 });
  world.timestep = STEP;
  const fixed = (
    hx: number,
    hy: number,
    hz: number,
    x: number,
    y: number,
    z: number,
    bounce = WALLS,
  ): RAPIER.Collider =>
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(hx, hy, hz)
        .setTranslation(x, y, z)
        .setFriction(0.5)
        .setRestitution(bounce)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max)
        .setCollisionGroups(groups(STATIC, PROP | LIMP)),
    );
  const floor = Array.from({ length: FLOOR_COLS }, (_, c) =>
    fixed(
      FLOOR_TILE / 2,
      0.5,
      DEEP / 2 + 0.5,
      -ROOM / 2 + FLOOR_TILE * (c + 0.5),
      -0.5,
      0,
      FLOOR_BOUNCE,
    ),
  );
  fixed(0.5, HIGH, DEEP, -ROOM / 2 - 0.7, HIGH, 0);
  fixed(0.5, HIGH, DEEP, ROOM / 2 + 0.7, HIGH, 0);
  fixed(ROOM, HIGH, 0.5, 0, HIGH, -DEEP / 2 - 0.5);
  fixed(ROOM, 0.5, DEEP, 0, HIGH + 0.5, 0);
  fixed(ROOM, HIGH, 0.5, 0, HIGH, 2.3);
  fixed(0.55, 0.43, 0.35, -3.4, 0.43, -2.5);
  fixed(0.55, 0.43, 0.35, 2.9, 0.43, -2.6);
  const group = new THREE.Group();
  const byCollider = new Map<number, Prop>();
  const touches = STATIC | PROP | LIMP;
  const spots: [Prop["kind"], number, number, number, number][] = [
    ["box", -2.4, 0, -1.75, 0.3],
    ["bottle", -2.3, 0.45, -1.7, 0.4],
    ["drip", -1.3, 0, -1.65, 0.2],
    ["yellowBin", 1.3, 0, -1.85, 0.1],
  ];
  const props = spots.map(([kind, x, y, z, yaw]) => {
    const p = spawnProp(world, kind, x, y, z, yaw, touches, byCollider);
    bake(p.mesh);
    group.add(p.mesh);
    return p;
  });
  const shed: { mesh: THREE.Object3D; body: RAPIER.RigidBody }[] = [];
  const rags = new Set<StaffRagdoll>();
  const state = { owed: 0 };
  return {
    group,
    limp(person, velocity, spin) {
      const rag = createStaffRagdoll(
        person,
        world,
        velocity,
        spin,
        groups(LIMP, STATIC | PROP),
        14,
        LIVELY,
      );
      rags.add(rag);
      const remove = rag.remove;
      return {
        ...rag,
        remove() {
          rags.delete(rag);
          remove();
        },
      };
    },
    loose(mesh, [hx, hy, hz], mass) {
      const body = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic().setCcdEnabled(true).setAngularDamping(0.6),
      );
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(hx, hy, hz)
          .setMass(mass)
          .setFriction(0.7)
          .setRestitution(0.2)
          .setCollisionGroups(groups(PROP, STATIC | PROP)),
        body,
      );
      body.setEnabled(false);
      mesh.visible = false;
      shed.push({ mesh, body });
      return {
        throw(at, q, v, spin) {
          mesh.visible = true;
          body.setEnabled(true);
          body.setTranslation(at, true);
          body.setRotation(q, true);
          body.setLinvel(v, true);
          body.setAngvel(spin, true);
        },
      };
    },
    sink(c) {
      const collider = floor[c];
      if (collider?.isEnabled()) {
        collider.setEnabled(false);
        for (const p of [...props, ...shed]) p.body.wakeUp();
      }
    },
    step(dt) {
      state.owed = Math.min(state.owed + dt, STEP * 6);
      while (state.owed >= STEP) {
        world.step();
        state.owed -= STEP;
      }
      for (const p of props) syncProp(p);
      for (const { mesh, body } of shed) {
        if (!mesh.visible || body.isSleeping()) continue;
        mesh.position.copy(body.translation());
        mesh.quaternion.copy(body.rotation());
      }
      for (const rag of rags) rag.read();
    },
    free() {
      world.free();
    },
    reset() {
      for (const c of floor) c.setEnabled(true);
      for (const p of props) homeProp(p);
      for (const { mesh, body } of shed) {
        mesh.visible = false;
        body.setEnabled(false);
      }
      for (const rag of [...rags]) rag.remove();
      rags.clear();
    },
  };
}

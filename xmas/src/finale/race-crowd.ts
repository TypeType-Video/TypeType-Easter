import type RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { blendPose, type Person } from "../ending/staff";
import { castActor, release, scatterPlaces, settle } from "./crowd-cast";
import { advance } from "./crowd-poses";
import { CHAIR, groups, LIMP, PROP, STATIC } from "./race-physics";
import { createStaffRagdoll, type StaffRagdoll } from "./staff-ragdoll";

const AHEAD = 80;
const BEHIND = 14;

type Mode = "idle" | "walk" | "cross" | "panic" | "down";
export type Place = {
  readonly z: number;
  readonly side: -1 | 1;
  readonly kind: "along" | "cross" | "chat";
  readonly lane: number;
  x: number;
  at: number;
  dir: number;
  phase: number;
  mode: Mode;
  rag: StaffRagdoll | null;
};
export type Actor = {
  readonly person: Person;
  readonly holder: THREE.Group;
  readonly body: RAPIER.RigidBody;
  readonly collider: RAPIER.Collider;
  readonly hips: THREE.Vector3;
  place: Place | null;
};

export type Crowd = {
  readonly group: THREE.Group;
  readonly places: readonly Place[];
  has(collider: number): boolean;
  hit(collider: number, velocity: THREE.Vector3): void;
  update(dt: number, time: number, racers: readonly (readonly [number, number, number])[]): void;
  reset(): void;
};

export function createCrowd(world: RAPIER.World, people: readonly Person[]): Crowd {
  const group = new THREE.Group();
  const turn = { yaw: 0 };
  const places = scatterPlaces();
  const actors = people.map((person, i) => castActor(world, group, person, i));
  const byCollider = new Map(actors.map((a) => [a.collider.handle, a]));
  for (const p of places) settle(p);
  const thrown = new THREE.Vector3();
  const spin = new THREE.Vector3();
  return {
    group,
    places,
    has: (collider) => byCollider.has(collider),
    hit(collider, velocity) {
      const a = byCollider.get(collider);
      const place = a?.place;
      if (!a || !place || place.mode === "down") return;
      place.mode = "down";
      a.collider.setEnabled(false);
      spin.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 14);
      place.rag = createStaffRagdoll(
        a.person,
        world,
        thrown.copy(velocity),
        spin,
        groups(LIMP, STATIC | PROP | CHAIR),
        12,
      );
    },
    update(dt, time, racers) {
      const me = racers[0];
      if (!me) return;
      const [, playerZ, playerV] = me;
      places.forEach((place, i) => {
        const a = actors[i % actors.length];
        if (!a) return;
        const near = place.z < playerZ + BEHIND && place.z > playerZ - AHEAD;
        if (!near) {
          if (a.place === place) release(a);
          return;
        }
        if (a.place !== place) {
          if (a.place) release(a);
          a.place = place;
          a.holder.visible = true;
        }
        if (place.mode === "down") {
          place.rag?.read();
          return;
        }
        const threat = racers.some(
          ([x, z, v]) =>
            v > 4 && z > place.at && z - place.at < 2 + v * 0.35 && Math.abs(x - place.x) < 1.1,
        );
        if (threat && place.mode !== "panic" && Math.sin(place.z * 3.1) > 0.3) {
          place.mode = "panic";
          place.dir = place.x >= 0 ? 1 : -1;
        }
        if (
          place.kind === "cross" &&
          place.mode === "idle" &&
          place.z > playerZ - Math.max(10, playerV * 1.3)
        )
          place.mode = "cross";
        const pose = advance(place, dt, time, turn);
        a.holder.position.set(place.x, 0.015 * Math.abs(Math.cos(place.phase)), place.at);
        a.holder.rotation.y = turn.yaw;
        blendPose(a.person, pose, pose, 0);
        a.body.setNextKinematicTranslation({ x: place.x, y: 0, z: place.at });
      });
    },
    reset() {
      for (const a of actors) release(a);
      for (const p of places) {
        settle(p);
        p.mode = p.kind === "along" ? "walk" : "idle";
      }
    },
  };
}

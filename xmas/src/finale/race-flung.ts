import type RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { CHAIR, LIMP, PROP, STATIC, WALKER } from "./race-physics";
import { homeProp, spawnProp, syncProp } from "./race-prop-body";
import type { Prop } from "./race-props";

const ARMS = ["bottle", "yellowBin", "plant", "bottle", "seat", "yellowBin"] as const;
const BURSTS: ReadonlySet<string> = new Set(["bottle", "yellowBin"]);
const ARMED = 0.1;
const LONGEST = 1.5;
const SHOCK = 2.2;
const NEAR = 4.2;
const STORE = -30;

export type Flung = {
  spare(): Prop | null;
  hold(p: Prop, at: THREE.Vector3, speed: number): void;
  toss(p: Prop, x: number, y: number, z: number): void;
  vanish(p: Prop): void;
};

export function explosive(p: Prop): boolean {
  return p.flung && BURSTS.has(p.kind);
}

export function createFlung(
  world: RAPIER.World,
  group: THREE.Group,
  byCollider: Map<number, Prop>,
): Flung & { update(z: number, blow: (p: Prop) => void): void; reset(): void } {
  const list = ARMS.map((kind, i) =>
    spawnProp(world, kind, i, STORE, 0, 0, STATIC | PROP | CHAIR | LIMP | WALKER, byCollider),
  );
  for (const p of list) {
    group.add(p.mesh);
    p.mesh.visible = false;
  }
  const state = { next: 0 };
  const flights = new Map<Prop, { since: number; readonly v: THREE.Vector3 }>();
  const v = new THREE.Vector3();
  const landed = (p: Prop, z: number): boolean => {
    const flight = flights.get(p);
    if (!flight) return false;
    const age = (performance.now() - flight.since) / 1000;
    v.copy(p.body.linvel());
    const shock = v.distanceTo(flight.v);
    flight.v.copy(v);
    const close = p.body.translation().z > z - NEAR;
    return age > LONGEST || (age > ARMED && (close || shock > SHOCK));
  };
  return {
    spare() {
      const p = list[state.next % list.length] ?? null;
      state.next += 1;
      if (p) homeProp(p);
      return p;
    },
    hold(p, at, speed) {
      p.mesh.visible = true;
      p.body.setTranslation({ x: at.x, y: at.y + 0.02, z: at.z }, true);
      p.body.setLinvel({ x: 0, y: 0, z: speed }, true);
      p.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    },
    toss(p, x, y, z) {
      p.flung = true;
      p.body.setLinvel({ x, y, z }, true);
      p.body.setAngvel({ x: 5, y: 2, z: 1.5 }, true);
      if (explosive(p)) flights.set(p, { since: performance.now(), v: new THREE.Vector3(x, y, z) });
    },
    vanish(p) {
      flights.delete(p);
      homeProp(p);
      p.mesh.visible = false;
    },
    update(z, blow) {
      for (const p of list) {
        if (p.mesh.visible) syncProp(p);
        if (landed(p, z)) blow(p);
      }
    },
    reset() {
      flights.clear();
      for (const p of list) {
        homeProp(p);
        p.mesh.visible = false;
      }
    },
  };
}

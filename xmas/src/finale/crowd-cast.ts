import RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { materialAs } from "../core/material-of";
import type { Person } from "../ending/staff";
import type { Actor, Place } from "./race-crowd";
import { FINISH, HALF } from "./race-hall";
import { CHAIR, groups, PROP, WALKER } from "./race-physics";

const SCRUBS = [0x4f86c6, 0x4f9a7a, 0xd88aa8, 0xf0f0ea, 0x26408a, 0x7a5fb0, 0x5fa8b8];

export function scatterPlaces(): Place[] {
  const places: Place[] = [];
  const state = { seed: 23 };
  const rnd = (): number => {
    state.seed = (state.seed * 16807) % 2147483647;
    return state.seed / 2147483647;
  };
  const add = (z: number, side: -1 | 1, kind: Place["kind"], lane: number): void => {
    places.push({
      z,
      side,
      kind,
      lane,
      x: 0,
      at: z,
      dir: 1,
      phase: rnd() * 6,
      mode: "idle",
      rag: null,
    });
  };
  for (const walk = { z: -36 }; walk.z > -FINISH + 30; walk.z -= 11 + rnd() * 9) {
    const { z } = walk;
    const r = rnd();
    const side = rnd() < 0.5 ? -1 : 1;
    const lane = (rnd() - 0.5) * 2 * (HALF - 0.75);
    if (r < 0.3) add(z, side, "cross", 0);
    else if (r < 0.62) add(z, side, "along", lane);
    else {
      const middle = lane * 0.7;
      add(z, 1, "chat", middle + 0.45);
      add(z, -1, "chat", middle - 0.45);
    }
  }
  return places;
}

export function castActor(
  world: RAPIER.World,
  group: THREE.Group,
  person: Person,
  i: number,
): Actor {
  person.root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const m = materialAs(node, THREE.MeshStandardMaterial);
    if (/mask/.test(m.name)) node.visible = false;
    if (/top-cloth|trousers-cloth|cap-cloth/.test(m.name))
      m.color.set(SCRUBS[(i * 3 + (/trousers/.test(m.name) ? 0 : 1)) % SCRUBS.length] ?? 0xffffff);
  });
  const holder = new THREE.Group();
  holder.add(person.root);
  holder.visible = false;
  group.add(holder);
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -20, 0),
  );
  const collider = world.createCollider(
    RAPIER.ColliderDesc.capsule(0.55, 0.26)
      .setTranslation(0, 0.86, 0)
      .setCollisionGroups(groups(WALKER, PROP | CHAIR))
      .setActiveCollisionTypes(
        RAPIER.ActiveCollisionTypes.DEFAULT | RAPIER.ActiveCollisionTypes.KINEMATIC_KINEMATIC,
      )
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),
    body,
  );
  const hips = person.bone("root").position.clone();
  return { person, holder, body, collider, hips, place: null };
}

export function settle(place: Place): void {
  place.mode = place.kind === "along" ? "walk" : "idle";
  place.x = place.kind === "cross" ? place.side * (HALF - 0.35) : place.lane;
  place.at = place.z;
  place.dir = place.kind === "along" ? 1 : -place.side;
}

export function release(a: Actor): void {
  if (a.place?.rag) {
    a.place.rag.remove();
    a.place.rag = null;
  }
  a.place = null;
  a.holder.visible = false;
  a.collider.setEnabled(true);
  a.body.setNextKinematicTranslation({ x: 0, y: -20, z: 0 });
  a.person.rest();
  a.person.bone("root").position.copy(a.hips);
}

import RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { groups, PROP } from "./race-physics";
import { type Kind, MODELS } from "./race-prop-models";
import type { Prop } from "./race-props";

const yAxis = new THREE.Vector3(0, 1, 0);

export function spawnProp(
  world: RAPIER.World,
  kind: Kind,
  x: number,
  y: number,
  z: number,
  yaw: number,
  touches: number,
  byCollider: Map<number, Prop>,
): Prop {
  const model = MODELS[kind];
  const turn = new THREE.Quaternion().setFromAxisAngle(yAxis, yaw);
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(x, y, z)
      .setRotation(turn)
      .setCcdEnabled(model.mass < 3)
      .setLinearDamping(0.15)
      .setAngularDamping(0.3)
      .setSleeping(true),
  );
  const mesh = model.build();
  mesh.position.set(x, y, z);
  mesh.quaternion.copy(turn);
  const prop: Prop = {
    kind,
    mass: model.mass,
    body,
    mesh,
    home: { x, y, z, yaw },
    struck: -1,
    flung: false,
  };
  for (const s of model.shapes) {
    const desc = s.round
      ? RAPIER.ColliderDesc.cylinder(s.half[1], s.round)
      : RAPIER.ColliderDesc.cuboid(s.half[0], s.half[1], s.half[2]);
    const collider = world.createCollider(
      desc
        .setTranslation(s.at[0], s.at[1], s.at[2])
        .setMass(model.mass / model.shapes.length)
        .setFriction(0.55)
        .setRestitution(0.2)
        .setCollisionGroups(groups(PROP, touches)),
      body,
    );
    byCollider.set(collider.handle, prop);
  }
  return prop;
}

export function homeProp(p: Prop): void {
  const { x, y, z, yaw } = p.home;
  const turn = new THREE.Quaternion().setFromAxisAngle(yAxis, yaw);
  p.body.setTranslation({ x, y, z }, false);
  p.body.setRotation(turn, false);
  p.body.setLinvel({ x: 0, y: 0, z: 0 }, false);
  p.body.setAngvel({ x: 0, y: 0, z: 0 }, false);
  p.body.sleep();
  p.mesh.position.set(x, y, z);
  p.mesh.quaternion.copy(turn);
  p.struck = -1;
  p.flung = false;
}

export function syncProp(p: Prop): void {
  if (p.body.isSleeping()) return;
  const t = p.body.translation();
  const r = p.body.rotation();
  p.mesh.position.set(t.x, t.y, t.z);
  p.mesh.quaternion.set(r.x, r.y, r.z, r.w);
}

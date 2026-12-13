import RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import type { Person } from "../ending/staff";
import { AXES, LIMBS, type Limb } from "./staff-limbs";

export type Give = { readonly bounce: number; readonly drag: number; readonly turnDrag: number };
const SOFT: Give = { bounce: 0.25, drag: 0.1, turnDrag: 0.8 };

export type StaffRagdoll = {
  readonly bodies: readonly RAPIER.RigidBody[];
  readonly colliders: readonly RAPIER.Collider[];
  read(): void;
  hips(): THREE.Vector3;
  speed(): number;
  remove(): void;
};

type Part = {
  readonly limb: Limb;
  readonly bone: THREE.Bone;
  readonly body: RAPIER.RigidBody;
  readonly offset: THREE.Quaternion;
};

const a = new THREE.Vector3();
const b = new THREE.Vector3();
const q = new THREE.Quaternion();
const parentQ = new THREE.Quaternion();
const up = new THREE.Vector3(0, 1, 0);

export function createStaffRagdoll(
  person: Person,
  world: RAPIER.World,
  velocity: THREE.Vector3,
  spin: THREE.Vector3,
  groups: number,
  flail = 0,
  give: Give = SOFT,
): StaffRagdoll {
  person.root.updateWorldMatrix(true, true);
  const parts = new Map<string, Part>();
  const colliders: RAPIER.Collider[] = [];
  for (const limb of LIMBS) {
    const bone = person.bone(limb.from);
    bone.getWorldPosition(a);
    if (limb.to) person.bone(limb.to).getWorldPosition(b);
    else
      person
        .bone("neck01")
        .getWorldPosition(b)
        .sub(a)
        .negate()
        .normalize()
        .multiplyScalar(0.24)
        .add(a);
    const length = a.distanceTo(b);
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(a.x, a.y, a.z)
        .setLinvel(velocity.x, velocity.y, velocity.z)
        .setAngvel({
          x: spin.x + (Math.random() - 0.5) * flail,
          y: spin.y + (Math.random() - 0.5) * flail,
          z: spin.z + (Math.random() - 0.5) * flail,
        })
        .setLinearDamping(give.drag)
        .setAngularDamping(give.turnDrag)
        .setCcdEnabled(true),
    );
    const mid = b.clone().add(a).multiplyScalar(0.5).sub(a);
    const tilt = new THREE.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize());
    const half = Math.max(0.01, length / 2 - limb.radius * 0.5);
    colliders.push(
      world.createCollider(
        RAPIER.ColliderDesc.capsule(half, limb.radius)
          .setTranslation(mid.x, mid.y, mid.z)
          .setRotation(tilt)
          .setMass(limb.mass)
          .setFriction(0.7)
          .setRestitution(give.bounce)
          .setCollisionGroups(groups),
        body,
      ),
    );
    const offset = bone.getWorldQuaternion(new THREE.Quaternion());
    const parent = limb.parent ? parts.get(limb.parent) : undefined;
    if (parent) {
      const p = parent.body.translation();
      const anchor = { x: a.x - p.x, y: a.y - p.y, z: a.z - p.z };
      const handle = world.createImpulseJoint(
        RAPIER.JointData.spherical(anchor, { x: 0, y: 0, z: 0 }),
        parent.body,
        body,
        true,
      ).handle;
      const raw = world.impulseJoints.raw;
      for (const axis of AXES) raw.jointSetLimits(handle, axis, -limb.swing, limb.swing);
      raw.jointSetContactsEnabled(handle, false);
    }
    parts.set(limb.name, { limb, bone, body, offset });
  }
  const bodies = [...parts.values()].map((p) => p.body);
  const at = new THREE.Vector3();
  return {
    bodies,
    colliders,
    read() {
      for (const part of parts.values()) {
        const r = part.body.rotation();
        q.set(r.x, r.y, r.z, r.w).multiply(part.offset);
        const parent = part.bone.parent;
        if (!parent) continue;
        parent.updateWorldMatrix(true, false);
        parent.getWorldQuaternion(parentQ);
        part.bone.quaternion.copy(parentQ.invert().multiply(q));
        if (!part.limb.parent) {
          const t = part.body.translation();
          part.bone.position.copy(parent.worldToLocal(a.set(t.x, t.y, t.z)));
        }
        part.bone.updateMatrixWorld(true);
      }
    },
    hips() {
      const t = bodies[0]?.translation();
      return t ? at.set(t.x, t.y, t.z) : at;
    },
    speed() {
      const v = bodies[0]?.linvel();
      return v ? Math.hypot(v.x, v.y, v.z) : 0;
    },
    remove() {
      for (const body of bodies) world.removeRigidBody(body);
    },
  };
}

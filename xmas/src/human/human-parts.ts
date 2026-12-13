import RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { jointOf } from "./human-joints";
import type { HumanModel, Piece } from "./human-model";
import { BODY_MASS, SEGMENTS, type SegmentName } from "./human-segments";

export const WALL = 1;
export const HARD = 256;
export const HUNG = 512;
const TORSO = 2;
const ARM_L = 4;
const ARM_R = 8;
const LEG_L = 16;
const LEG_R = 32;
const GIRDLE = 64;
const UPPER = 128;
const TOUCHES: Record<number, number> = {
  [TORSO]: WALL | ARM_L | ARM_R,
  [ARM_L]: WALL | TORSO | ARM_R | UPPER | LEG_L | LEG_R,
  [ARM_R]: WALL | TORSO | ARM_L | UPPER | LEG_L | LEG_R,
  [UPPER]: WALL | ARM_L | ARM_R | LEG_L | LEG_R,
  [LEG_L]: WALL | ARM_L | ARM_R | UPPER | LEG_R,
  [LEG_R]: WALL | ARM_L | ARM_R | UPPER | LEG_L,
  [GIRDLE]: WALL,
};
export function groups(member: number, touches: number): number {
  return (member << 16) | touches;
}

function groupOf(name: SegmentName): number {
  if (name.startsWith("girdle")) return GIRDLE;
  if (name === "armL" || name === "armR") return UPPER;
  if (/^(arm|fore|hand)L$/.test(name)) return ARM_L;
  if (/^(arm|fore|hand)R$/.test(name)) return ARM_R;
  if (/^(thigh|shin|foot)L$/.test(name)) return LEG_L;
  if (/^(thigh|shin|foot)R$/.test(name)) return LEG_R;
  return TORSO;
}

export type Part = {
  readonly name: SegmentName;
  readonly piece: Piece;
  readonly body: RAPIER.RigidBody;
  readonly collider: RAPIER.Collider;
  readonly joint: number | null;
  readonly mass: number;
  readonly inertia: number;
};

type RawAxis = Parameters<RAPIER.ImpulseJointSet["raw"]["jointSetLimits"]>[1];
type RawModel = Parameters<RAPIER.ImpulseJointSet["raw"]["jointConfigureMotorModel"]>[2];
export const AXES: readonly RawAxis[] = [3, 4, 5];
const ACCELERATION: RawModel = 0;
export const LEAST_INERTIA = 0.4 * 1.5 * 0.07 * 0.07;

export function buildParts(model: HumanModel, world: RAPIER.World): Map<SegmentName, Part> {
  const parts = new Map<SegmentName, Part>();
  for (const s of SEGMENTS) {
    const piece = model.pieces.get(s.name);
    if (!piece) throw new Error(`piece ${s.name} missing`);
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(piece.centre.x, piece.centre.y, piece.centre.z)
        .setCcdEnabled(true)
        .setLinearDamping(0.05)
        .setAngularDamping(0.4),
    );
    const along = piece.b.clone().sub(piece.a);
    const half = along.length() / 2;
    const tilt = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      along.normalize(),
    );
    const mass = s.mass * BODY_MASS;
    const g = groupOf(s.name);
    const collider = world.createCollider(
      RAPIER.ColliderDesc.capsule(Math.max(1e-3, half), piece.radius)
        .setRotation(tilt)
        .setMass(mass)
        .setFriction(0.8)
        .setRestitution(0)
        .setCollisionGroups(groups(g, (TOUCHES[g] ?? WALL) | HUNG))
        .setActiveEvents(RAPIER.ActiveEvents.NONE),
      body,
    );
    body.setAdditionalMassProperties(
      0,
      { x: 0, y: 0, z: 0 },
      { x: LEAST_INERTIA, y: LEAST_INERTIA, z: LEAST_INERTIA },
      { x: 0, y: 0, z: 0, w: 1 },
      false,
    );
    const state: { joint: number | null } = { joint: null };
    const raw = world.impulseJoints.raw;
    if (s.parent) {
      const parent = parts.get(s.parent);
      if (!parent) throw new Error(`parent of ${s.name} missing`);
      const a1 = piece.joint.clone().sub(parent.piece.centre);
      const a2 = piece.joint.clone().sub(piece.centre);
      const handle = world.createImpulseJoint(
        RAPIER.JointData.spherical(a1, a2),
        parent.body,
        body,
        true,
      ).handle;
      state.joint = handle;
      const spec = jointOf(s.name, s.side);
      const ranges = [spec.radians.x, spec.radians.y, spec.radians.z];
      AXES.forEach((axis, k) => {
        const r = ranges[k];
        if (r) raw.jointSetLimits(handle, axis, r[0], r[1]);
        raw.jointConfigureMotorModel(handle, axis, ACCELERATION);
        raw.jointSetMotorMaxForce(handle, axis, spec.torque);
      });
      raw.jointSetContactsEnabled(handle, false);
    }
    parts.set(s.name, {
      name: s.name,
      piece,
      body,
      collider,
      joint: state.joint,
      mass,
      inertia: mass * (piece.radius * piece.radius * 0.5 + (half * half) / 3),
    });
  }

  return parts;
}

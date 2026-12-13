import type RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { type JointAngles, jointOf } from "./human-joints";
import { type Frame, type Frames, forward, newFrames, turnOf } from "./human-kinematics";
import type { HumanModel } from "./human-model";
import { AXES, buildParts, LEAST_INERTIA, type Part } from "./human-parts";
import type { SegmentName } from "./human-segments";

export type Drive = {
  readonly part: SegmentName;
  readonly to: Frame;
  readonly hz: number;
  readonly force: number;
  readonly torque: number;
  readonly carry: number;
  readonly load?: number;
  readonly spin?: number;
};

export type Ragdoll = {
  readonly world: RAPIER.World;
  readonly parts: ReadonlyMap<SegmentName, Part>;
  pose(angles: JointAngles, strength?: number): void;
  place(pelvis: Frame, angles: JointAngles, only?: readonly SegmentName[]): void;
  shift(by: THREE.Vector3): void;
  step(dt: number, drives: readonly Drive[], haste: number): void;
  read(out: Frames, between?: number): Frames;
};

export const STEP = 1 / 120;

const SOLVER_PASSES = 8;
const CONTACT_HZ = 60;

export function createRagdoll(model: HumanModel, world: RAPIER.World): Ragdoll {
  world.integrationParameters.numSolverIterations = SOLVER_PASSES;
  world.integrationParameters.contact_natural_frequency = CONTACT_HZ;
  const parts = buildParts(model, world);

  const turn = new THREE.Quaternion();
  const frames = newFrames();
  const last = newFrames();
  const p = new THREE.Vector3();
  const err = new THREE.Quaternion();
  const q = new THREE.Quaternion();
  const w = new THREE.Vector3();

  return {
    world,
    parts,
    pose(angles, strength = 1) {
      for (const part of parts.values()) {
        const { joint } = part;
        if (joint === null) continue;
        const spec = jointOf(part.name, part.piece.segment.side);
        const omega = 2 * Math.PI * spec.hz;
        turnOf(part.name, part.piece.segment.side, angles, turn);
        if (turn.w < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w);
        AXES.forEach((axis, k) => {
          const along = k === 0 ? turn.x : k === 1 ? turn.y : turn.z;
          world.impulseJoints.raw.jointConfigureMotorPosition(
            joint,
            axis,
            2 * Math.asin(Math.min(1, Math.max(-1, along))),
            omega * omega * strength,
            2 * omega * Math.sqrt(Math.max(strength, 1e-3)),
          );
        });
      }
    },
    place(pelvis, angles, only) {
      forward(model, pelvis, angles, frames);
      for (const part of parts.values()) {
        const f = frames.get(part.name);
        if (!f || (only && !only.includes(part.name))) continue;
        last.get(part.name)?.p.copy(f.p);
        last.get(part.name)?.q.copy(f.q);
        part.body.setTranslation(f.p, false);
        part.body.setRotation(f.q, false);
        part.body.setLinvel({ x: 0, y: 0, z: 0 }, false);
        part.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      }
    },
    shift(by) {
      for (const part of parts.values()) {
        const t = part.body.translation();
        part.body.setTranslation({ x: t.x + by.x, y: t.y + by.y, z: t.z + by.z }, true);
        last.get(part.name)?.p.add(by);
      }
    },
    step(dt, drives, haste) {
      this.read(last);
      for (const d of drives) {
        const part = parts.get(d.part);
        if (!part) continue;
        const { body } = part;
        const omega = 2 * Math.PI * d.hz;
        const t = body.translation();
        const v = body.linvel();
        const pull = ((d.load ?? part.mass) / part.mass) * dt;
        const soften = 1 + pull * (omega * omega * dt + 2 * omega);
        p.set(d.to.p.x - t.x, d.to.p.y - t.y, d.to.p.z - t.z)
          .clampLength(0, (2 * haste) / omega)
          .multiplyScalar(omega * omega)
          .sub(w.set(v.x, v.y, v.z).multiplyScalar(2 * omega + omega * omega * dt))
          .multiplyScalar(((d.load ?? part.mass) * dt) / soften);
        p.y += d.carry * 9.81 * dt;
        clampLength(p, d.force * dt);
        body.applyImpulse(p, true);
        const r = body.rotation();
        q.set(r.x, r.y, r.z, r.w);
        err.copy(d.to.q).multiply(q.invert());
        if (err.w < 0) err.set(-err.x, -err.y, -err.z, -err.w);
        const angle = 2 * Math.acos(Math.min(1, err.w));
        const s = Math.sqrt(Math.max(1e-12, 1 - err.w * err.w));
        const av = body.angvel();
        const turn = ((d.spin ?? part.inertia) / (part.inertia + LEAST_INERTIA)) * dt;
        const ease = 1 + turn * (omega * omega * dt + 2 * omega);
        w.set(err.x / s, err.y / s, err.z / s)
          .multiplyScalar(angle * omega * omega)
          .sub(p.set(av.x, av.y, av.z).multiplyScalar(2 * omega + omega * omega * dt))
          .multiplyScalar(((d.spin ?? part.inertia) * dt) / ease);
        clampLength(w, d.torque * dt);
        body.applyTorqueImpulse(w, true);
      }
      world.timestep = dt;
      world.step();
    },
    read(out, between = 1) {
      for (const part of parts.values()) {
        const f = out.get(part.name);
        if (!f) continue;
        const t = part.body.translation();
        const r = part.body.rotation();
        f.p.set(t.x, t.y, t.z);
        f.q.set(r.x, r.y, r.z, r.w);
        const from = between < 1 ? last.get(part.name) : undefined;
        if (!from) continue;
        f.p.lerpVectors(from.p, f.p, between);
        f.q.slerpQuaternions(from.q, f.q, between);
      }
      return out;
    },
  };
}

function clampLength(v: THREE.Vector3, most: number): void {
  const l = v.length();
  if (l > most) v.multiplyScalar(most / l);
}

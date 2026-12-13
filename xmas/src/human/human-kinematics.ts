import * as THREE from "three";
import { indices } from "../core/range";
import { FINGERS, FOLLOWS } from "./human-follows";
import { type JointAngles, targetOf } from "./human-joints";
import type { HumanModel } from "./human-model";
import { SEGMENTS, type SegmentName } from "./human-segments";

export type Frame = { readonly p: THREE.Vector3; readonly q: THREE.Quaternion };
export type Frames = Map<SegmentName, Frame>;

const euler = new THREE.Euler();

export function turnOf(
  name: SegmentName,
  side: number,
  angles: JointAngles,
  out: THREE.Quaternion,
): THREE.Quaternion {
  const t = targetOf(name, side, angles);
  return out.setFromEuler(euler.set(t.x, t.y, t.z, "XZY"));
}

export function newFrames(): Frames {
  return new Map(
    SEGMENTS.map((s) => [s.name, { p: new THREE.Vector3(), q: new THREE.Quaternion() }]),
  );
}

const offset = new THREE.Vector3();
const turn = new THREE.Quaternion();

export function forward(
  model: HumanModel,
  pelvis: Frame,
  angles: JointAngles,
  out: Frames,
): Frames {
  for (const s of SEGMENTS) {
    const f = out.get(s.name);
    const piece = model.pieces.get(s.name);
    if (!f || !piece) continue;
    if (!s.parent) {
      f.p.copy(pelvis.p);
      f.q.copy(pelvis.q);
      continue;
    }
    const parent = out.get(s.parent);
    const up = model.pieces.get(s.parent);
    if (!parent || !up) continue;
    f.q.copy(parent.q).multiply(turnOf(s.name, s.side, angles, turn));
    const joint = offset.copy(piece.joint).sub(up.centre).applyQuaternion(parent.q).add(parent.p);
    f.p.copy(piece.centre).sub(piece.joint).applyQuaternion(f.q).add(joint);
  }
  return out;
}

const relative = new THREE.Quaternion();
const twist = new THREE.Quaternion();
const swing = new THREE.Quaternion();
const IDENTITY = new THREE.Quaternion();
const unTwist = new THREE.Quaternion();

function shareTwist(
  a: THREE.Quaternion,
  b: THREE.Quaternion,
  t: number,
  out: THREE.Quaternion,
): THREE.Quaternion {
  relative.copy(a).invert().multiply(b);
  twist.set(0, relative.y, 0, relative.w);
  if (twist.lengthSq() < 1e-12) twist.identity();
  else twist.normalize();
  swing.copy(relative).multiply(unTwist.copy(twist).invert());
  return out
    .copy(a)
    .multiply(swing)
    .multiply(twist.slerp(IDENTITY, 1 - t));
}

const wanted = new Map<string, THREE.Quaternion>();

function freshTurn(turns: Map<string, THREE.Quaternion>, bone: string): THREE.Quaternion {
  const turn = new THREE.Quaternion();
  turns.set(bone, turn);
  return turn;
}
const parentWorld = new THREE.Quaternion();
const local = new THREE.Quaternion();
const blend = new THREE.Quaternion();
const rootAt = new THREE.Vector3();
const turned = new THREE.Matrix4();

const CURL: readonly (readonly [number, number])[] = [
  [10, 35],
  [15, 40],
  [8, 25],
];
const PALMWARD = new THREE.Vector3(0, 0, 1);
const curl = new THREE.Quaternion();

export function skin(
  model: HumanModel,
  frames: Frames,
  grip: { readonly L: number; readonly R: number } = { L: 0, R: 0 },
): void {
  for (const f of FOLLOWS) {
    const from = frames.get(f.from);
    const to = frames.get(f.to);
    const rest = model.neutral.get(f.bone);
    if (!from || !to || !rest) continue;
    if (f.from === f.to) blend.copy(from.q);
    else if (f.twist) shareTwist(from.q, to.q, f.t, blend);
    else blend.copy(from.q).slerp(to.q, f.t);
    (wanted.get(f.bone) ?? freshTurn(wanted, f.bone)).copy(blend).multiply(rest);
  }
  for (const f of FINGERS) {
    const hand = frames.get(`hand${f.side}`);
    const rest = model.neutral.get(f.bone);
    if (!hand || !rest) continue;
    const live = { degrees: 0 };
    for (const j of indices(0, f.joint))
      live.degrees += (CURL[j]?.[0] ?? 0) + (CURL[j]?.[1] ?? 0) * grip[f.side];
    curl.setFromAxisAngle(PALMWARD, ((f.side === "L" ? -1 : 1) * live.degrees * Math.PI) / 180);
    (wanted.get(f.bone) ?? freshTurn(wanted, f.bone)).copy(hand.q).multiply(curl).multiply(rest);
  }
  const pelvis = frames.get("pelvis");
  const root = model.bones.get("root");
  if (!pelvis || !root) return;
  const stack: THREE.Object3D[] = [root];
  root.parent?.updateWorldMatrix(true, false);
  rootAt.copy(model.rootOffset).applyQuaternion(pelvis.q).add(pelvis.p);
  if (root.parent) root.parent.worldToLocal(root.position.copy(rootAt));
  while (stack.length > 0) {
    const b = stack.pop();
    if (!b) break;
    const want = wanted.get(b.name);
    if (want && b.parent) {
      parentWorld.setFromRotationMatrix(turned.extractRotation(b.parent.matrixWorld));
      b.quaternion.copy(local.copy(parentWorld).invert().multiply(want));
    }
    b.updateMatrix();
    if (b.parent) b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix);
    for (const c of b.children) if (c instanceof THREE.Bone) stack.push(c);
  }
}

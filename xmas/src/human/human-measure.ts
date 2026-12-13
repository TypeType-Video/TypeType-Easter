import * as THREE from "three";
import { lineage } from "../core/lineage";
import { indices } from "../core/range";
import type { Piece } from "./human-model";
import { SEGMENTS, type SegmentName } from "./human-segments";

const DOWN = new THREE.Vector3(0, -1, 0);
const FORWARD = new THREE.Vector3(0, 0, 1);

type Measured = Piece & {
  readonly local: { a: THREE.Vector3; b: THREE.Vector3; joint: THREE.Vector3 };
};

export function measure(
  meshes: readonly THREE.SkinnedMesh[],
  bone: (name: string) => THREE.Bone,
): Map<SegmentName, Measured> {
  const owner = new Map<string, SegmentName>();
  for (const s of SEGMENTS) for (const name of s.owns) owner.set(name, s.name);
  const pieceOf = (b: THREE.Object3D | null): SegmentName | null => {
    for (const at of lineage(b)) {
      const found = owner.get(at.name);
      if (found) return found;
    }
    return null;
  };
  const points = new Map<SegmentName, THREE.Vector3[]>(SEGMENTS.map((s) => [s.name, []]));
  const p = new THREE.Vector3();
  for (const mesh of meshes) {
    const position = mesh.geometry.getAttribute("position");
    const index = mesh.geometry.getAttribute("skinIndex");
    const weight = mesh.geometry.getAttribute("skinWeight");
    for (const i of indices(0, position.count)) {
      const live = { best: 0, heaviest: -1 };
      for (const k of indices(0, 4)) {
        if (weight.getComponent(i, k) > live.heaviest) {
          live.heaviest = weight.getComponent(i, k);
          live.best = index.getComponent(i, k);
        }
      }
      const name = pieceOf(mesh.skeleton.bones[live.best] ?? null);
      if (!name) continue;
      mesh.getVertexPosition(i, p);
      points.get(name)?.push(p.clone().applyMatrix4(mesh.matrixWorld));
    }
  }
  const out = new Map<SegmentName, Measured>();
  for (const s of SEGMENTS) {
    const start = bone(s.start).getWorldPosition(new THREE.Vector3());
    const end = bone(s.end).getWorldPosition(new THREE.Vector3());
    const held = { from: start };
    const kept = { axis: end.clone().sub(start).normalize() };
    if (s.name === "pelvis") {
      const left = bone("upperleg01L").getWorldPosition(new THREE.Vector3());
      const right = bone("upperleg01R").getWorldPosition(new THREE.Vector3());
      held.from = left.clone().add(right).multiplyScalar(0.5);
      kept.axis = left.sub(right).normalize();
    }
    const cloud = points.get(s.name) ?? [];
    const shift = new THREE.Vector3();
    for (const q of cloud) shift.add(q.clone().sub(held.from).projectOnPlane(kept.axis));
    if (cloud.length > 0) held.from = held.from.clone().addScaledVector(shift, 1 / cloud.length);
    const along = cloud.map((q) => q.clone().sub(held.from).dot(kept.axis));
    const lo = s.name === "pelvis" ? quantile(along, 0.03) : Math.max(0, quantile(along, 0.02));
    const hi = quantile(along, 0.98);
    const off = cloud.map((q, i) =>
      q
        .clone()
        .sub(held.from)
        .addScaledVector(kept.axis, -(along[i] ?? 0))
        .length(),
    );
    const radius = Math.min(quantile(off, 0.5), 0.5 * (hi - lo));
    const a = held.from.clone().addScaledVector(kept.axis, lo + radius);
    const b = held.from.clone().addScaledVector(kept.axis, Math.max(lo + radius, hi - radius));
    const inv = bone(s.start).matrixWorld.clone().invert();
    out.set(s.name, {
      segment: s,
      centre: a.clone().add(b).multiplyScalar(0.5),
      a,
      b,
      radius,
      joint: start,
      local: {
        a: a.clone().applyMatrix4(inv),
        b: b.clone().applyMatrix4(inv),
        joint: start.clone().applyMatrix4(inv),
      },
    });
  }
  return out;
}

export function carry(piece: Measured, bone: (name: string) => THREE.Bone): Piece {
  const m = bone(piece.segment.start).matrixWorld;
  const a = piece.local.a.clone().applyMatrix4(m);
  const b = piece.local.b.clone().applyMatrix4(m);
  return {
    segment: piece.segment,
    a,
    b,
    radius: piece.radius,
    centre: a.clone().add(b).multiplyScalar(0.5),
    joint: piece.local.joint.clone().applyMatrix4(m),
  };
}

function aim(b: THREE.Bone, from: THREE.Vector3, to: THREE.Vector3, want: THREE.Vector3): void {
  const turn = new THREE.Quaternion().setFromUnitVectors(to.clone().sub(from).normalize(), want);
  spin(b, turn);
}

function spin(b: THREE.Bone, turn: THREE.Quaternion): void {
  const parent = b.parent?.getWorldQuaternion(new THREE.Quaternion()) ?? new THREE.Quaternion();
  const world = b.getWorldQuaternion(new THREE.Quaternion()).premultiply(turn);
  b.quaternion.copy(parent.invert().multiply(world));
  b.updateMatrixWorld(true);
}

export function neutralize(bone: (name: string) => THREE.Bone): void {
  const at = (name: string): THREE.Vector3 => bone(name).getWorldPosition(new THREE.Vector3());
  for (const s of ["L", "R"]) {
    aim(bone(`upperarm01${s}`), at(`upperarm01${s}`), at(`lowerarm01${s}`), DOWN);
    aim(bone(`lowerarm01${s}`), at(`lowerarm01${s}`), at(`wrist${s}`), DOWN);
    const across = at(`metacarpal1${s}`)
      .sub(at(`metacarpal4${s}`))
      .setY(0)
      .normalize();
    const twist = new THREE.Quaternion().setFromUnitVectors(across, FORWARD);
    spin(bone(`lowerarm01${s}`), twist);
    aim(bone(`wrist${s}`), at(`wrist${s}`), at(`finger3-1${s}`), DOWN);
    aim(bone(`upperleg01${s}`), at(`upperleg01${s}`), at(`lowerleg01${s}`), DOWN);
    aim(bone(`lowerleg01${s}`), at(`lowerleg01${s}`), at(`foot${s}`), DOWN);
  }
}

function quantile(values: readonly number[], q: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((x, y) => x - y);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(q * (sorted.length - 1))))] ?? 0;
}

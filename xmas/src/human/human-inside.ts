import * as THREE from "three";
import { indices } from "../core/range";
import type { Part } from "./human-parts";
import type { Ragdoll } from "./human-ragdoll";
import type { Wall } from "./human-wall";

const SAMPLES = [-1, 0, 1] as const;
const SLACK = 0.01;
const PLACING = 12;
const RECOVERY = 0.02;

const axis = new THREE.Vector3();
const at = new THREE.Vector3();
const normal = new THREE.Vector3();
const centre = new THREE.Vector3();
const q = new THREE.Quaternion();

export function deepest(ragdoll: Ragdoll, wall: Wall): { part: string; depth: number } {
  const state = { worst: { part: "", depth: 0 } };
  for (const part of ragdoll.parts.values()) {
    const sink = sinkOf(part, wall);
    if (sink.depth > state.worst.depth) state.worst = { part: part.name, depth: sink.depth };
  }
  return state.worst;
}

export function keepInside(ragdoll: Ragdoll, wall: Wall, all: boolean): number {
  const live = { moved: 0 };
  for (const part of ragdoll.parts.values()) {
    const sink = sinkOf(part, wall);
    const past = sink.clear < 0;
    if (sink.depth <= SLACK || (!all && !past)) continue;
    const by = all ? sink.depth : Math.min(sink.depth, RECOVERY);
    const t = part.body.translation();
    part.body.setTranslation(
      {
        x: t.x + sink.normal.x * by,
        y: t.y + sink.normal.y * by,
        z: t.z + sink.normal.z * by,
      },
      true,
    );
    const v = part.body.linvel();
    const into = Math.min(0, v.x * sink.normal.x + v.y * sink.normal.y + v.z * sink.normal.z);
    part.body.setLinvel(
      {
        x: v.x - into * sink.normal.x,
        y: v.y - into * sink.normal.y,
        z: v.z - into * sink.normal.z,
      },
      true,
    );
    live.moved += 1;
  }
  return live.moved;
}

type Sink = { depth: number; clear: number; normal: THREE.Vector3 };
const sink: Sink = { depth: 0, clear: 0, normal: new THREE.Vector3() };

function sinkOf(part: Part, wall: Wall): Sink {
  const t = part.body.translation();
  const r = part.body.rotation();
  centre.set(t.x, t.y, t.z);
  q.set(r.x, r.y, r.z, r.w);
  const { a, b, radius } = part.piece;
  const half = a.distanceTo(b) / 2;
  axis.copy(b).sub(a).normalize();
  axis.applyQuaternion(q);
  sink.depth = 0;
  sink.clear = Number.POSITIVE_INFINITY;
  for (const s of SAMPLES) {
    at.copy(centre).addScaledVector(axis, s * half);
    const clear = wall.clearance(at, normal);
    if (radius - clear > sink.depth) {
      sink.depth = radius - clear;
      sink.normal.copy(normal);
    }
    sink.clear = Math.min(sink.clear, clear);
  }
  return sink;
}

export function settleInside(ragdoll: Ragdoll, wall: Wall): void {
  for (const _ of indices(0, PLACING)) if (keepInside(ragdoll, wall, true) <= 0) return;
}

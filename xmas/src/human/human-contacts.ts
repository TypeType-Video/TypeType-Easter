import * as THREE from "three";
import { jointExcess } from "./human-check";
import type { Frames } from "./human-kinematics";
import type { HumanModel } from "./human-model";
import type { Posture } from "./human-postures";
import { bump } from "./human-postures";
import type { Drive, Ragdoll } from "./human-ragdoll";
import type { SegmentName } from "./human-segments";
import type { Wall } from "./human-wall";

const PRESS = 0.85;
const FEEL = 0.6;
const REACH = 0.45;
const STRAIN = 10;

function strained(ragdoll: Ragdoll, part: SegmentName): boolean {
  const parent = ragdoll.parts.get(part)?.piece.segment.parent;
  return (
    jointExcess(ragdoll, part).degrees > STRAIN ||
    (parent !== null && parent !== undefined && jointExcess(ragdoll, parent).degrees > STRAIN)
  );
}

type Hold = { at: THREE.Vector3; normal: THREE.Vector3; on: boolean };

export type Contacts = {
  drives(
    posture: Posture,
    phase: number,
    goal: Frames,
    ragdoll: Ragdoll,
    sliding: boolean,
  ): Drive[];
  held(): { part: SegmentName; at: THREE.Vector3; normal: THREE.Vector3 }[];
};

function newHold(holds: Map<SegmentName, Hold>, part: SegmentName): Hold {
  const hold = { at: new THREE.Vector3(), normal: new THREE.Vector3(), on: false };
  holds.set(part, hold);
  return hold;
}

export function createContacts(model: HumanModel, wall: Wall): Contacts {
  const holds = new Map<SegmentName, Hold>();
  const down = new THREE.Vector3();
  const from = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const state: { last: Posture | null } = { last: null };
  return {
    drives(posture, phase, goal, ragdoll, sliding) {
      if (posture !== state.last || sliding) {
        for (const h of holds.values()) h.on = false;
        state.last = posture;
      }
      const out: Drive[] = [];
      for (const spec of posture.planted) {
        const target = goal.get(spec.part);
        const piece = model.pieces.get(spec.part);
        if (!target || !piece) continue;
        const hold = holds.get(spec.part) ?? newHold(holds, spec.part);
        const inside = !sliding && bump(phase, spec.from, spec.span) > 0;
        if (
          !inside ||
          (hold.on && hold.at.distanceTo(target.p) > Math.max(0.2, REACH * posture.stride))
        )
          hold.on = false;
        if (hold.on && strained(ragdoll, spec.part)) hold.on = false;
        if (!inside) {
          out.push({ part: spec.part, to: target, hz: 3, force: 250, torque: 30, carry: 0 });
          continue;
        }
        if (!hold.on) {
          down.set(0, -1, 0);
          from.copy(target.p).addScaledVector(down, -0.25);
          if (!wall.cast(from, down, FEEL, hit, normal)) continue;
          hold.at.copy(hit).addScaledVector(normal, piece.radius * PRESS);
          hold.normal.copy(normal);
          hold.on = true;
        }
        out.push({
          part: spec.part,
          to: { p: hold.at, q: target.q },
          hz: 4,
          force: 900,
          torque: 60,
          carry: 0,
        });
      }
      return out;
    },
    held() {
      const out: { part: SegmentName; at: THREE.Vector3; normal: THREE.Vector3 }[] = [];
      for (const [part, h] of holds) if (h.on) out.push({ part, at: h.at, normal: h.normal });
      return out;
    },
  };
}

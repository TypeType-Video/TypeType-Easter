import * as THREE from "three";
import { settle } from "../core/ease";
import { blendPose, type Person, type Pose } from "../ending/staff";
import { GUARD, PX, turned } from "./fight-body";
import type { Fighter } from "./fight-moves";
import type { FightPhysics } from "./fight-physics";
import { W } from "./flat";
import { LIMP_BONES } from "./staff-limbs";
import type { StaffRagdoll } from "./staff-ragdoll";

const SETTLED = 0.7;
const QUIET_FOR = 0.25;
const LONGEST = 2.4;
const SHORTEST = 0.6;
const RISE = 1.05;
const KNEE_AT = 0.45;
const KNEEL_DROP = 0.42;

const KNEEL: Pose = {
  spine01: [0, 0.85, 0.45],
  head: [0, 0.1, 1],
  "upperleg01.L": [0.15, -0.15, 0.98],
  "lowerleg01.L": [0, -1, 0],
  "upperleg01.R": [-0.15, -1, -0.1],
  "lowerleg01.R": [0, -0.12, -1],
  "upperarm01.L": [0.3, -0.75, 0.55],
  "lowerarm01.L": [0, -0.6, 0.8],
  "upperarm01.R": [-0.35, -0.9, 0.3],
  "lowerarm01.R": [0, -1, 0.1],
};
const NAMES = [...new Set([...LIMP_BONES, ...Object.keys(KNEEL), ...Object.keys(GUARD)])].filter(
  (n) => n !== "root",
);

type Quats = Map<string, THREE.Quaternion>;
type State =
  | { kind: "flying"; rag: StaffRagdoll; since: number; quiet: number; out: boolean }
  | {
      kind: "rising";
      t: number;
      from: Quats;
      kneel: Quats;
      guard: Quats;
      rootFrom: THREE.Quaternion;
      hipsFrom: THREE.Vector3;
    };

export type Limbs = {
  knock(i: number, velocity: THREE.Vector3, spin: THREE.Vector3, out: boolean): void;
  busy(i: number): boolean;
  at(i: number): THREE.Vector3 | null;
  free(i: number): void;
  update(dt: number): void;
  reset(): void;
};

export function createLimbs(
  people: readonly Person[],
  fighters: readonly Fighter[],
  holders: readonly THREE.Object3D[],
  physics: FightPhysics,
): Limbs {
  const states: (State | null)[] = people.map(() => null);
  const restHips = people.map((p) => p.bone("root").position.clone());
  const restRoot = people.map((p) => p.bone("root").quaternion.clone());
  const hips = people.map(() => new THREE.Vector3());
  const q = new THREE.Quaternion();
  const parentQ = new THREE.Quaternion();
  const world = new THREE.Vector3();
  const read = (person: Person): Quats =>
    new Map(NAMES.map((n) => [n, person.bone(n).quaternion.clone()]));
  const apply = (person: Person, quats: Quats): void => {
    for (const [n, value] of quats) person.bone(n).quaternion.copy(value);
  };

  const getUp = (i: number, rag: StaffRagdoll): void => {
    const person = people[i];
    const f = fighters[i];
    const holder = holders[i];
    const other = fighters[1 - i];
    if (!person || !f || !holder || !other) return;
    const root = person.bone("root");
    root.updateWorldMatrix(true, false);
    root.getWorldPosition(world);
    const rootWorld = root.getWorldQuaternion(new THREE.Quaternion());
    const from = read(person);
    rag.remove();
    f.x = Math.max(30, Math.min(W - 30, world.x * PX + W / 2));
    f.facing = other.x >= f.x ? 1 : -1;
    holder.position.set(world.x, 0, 0);
    holder.rotation.set(0, turned(f.facing), 0);
    person.root.rotation.set(0, 0, 0);
    person.root.position.set(0, 0, 0);
    blendPose(person, KNEEL, KNEEL, 0);
    const kneel = read(person);
    blendPose(person, GUARD, GUARD, 0);
    const guard = read(person);
    apply(person, from);
    const parent = root.parent;
    if (!parent) return;
    parent.updateWorldMatrix(true, false);
    const hipsFrom = parent.worldToLocal(world.clone());
    const rootFrom = parent.getWorldQuaternion(parentQ).invert().multiply(rootWorld);
    root.position.copy(hipsFrom);
    root.quaternion.copy(rootFrom);
    states[i] = { kind: "rising", t: 0, from, kneel, guard, rootFrom, hipsFrom };
  };

  return {
    knock(i, velocity, spin, out) {
      const person = people[i];
      const f = fighters[i];
      const now = states[i];
      if (now?.kind === "flying") now.out ||= out;
      if (!person || !f || now?.kind === "flying") return;
      const rag = physics.limp(person, velocity, spin);
      states[i] = { kind: "flying", rag, since: 0, quiet: 0, out };
      f.move = null;
    },
    busy: (i) => states[i] !== null,
    at(i) {
      const s = states[i];
      if (!s) return null;
      if (s.kind === "flying") return hips[i]?.copy(s.rag.hips()) ?? null;
      return holders[i]?.getWorldPosition(hips[i] ?? world) ?? null;
    },
    free(i) {
      const s = states[i];
      if (s?.kind === "flying") s.rag.remove();
      states[i] = null;
    },
    update(dt) {
      states.forEach((s, i) => {
        const f = fighters[i];
        const person = people[i];
        if (!s || !f || !person) return;
        f.down = Math.max(f.down, 0.2);
        f.vx = 0;
        if (s.kind === "flying") {
          s.since += dt;
          s.quiet = s.rag.speed() < SETTLED ? s.quiet + dt : 0;
          f.x = Math.max(30, Math.min(W - 30, s.rag.hips().x * PX + W / 2));
          if (!s.out && s.since > SHORTEST && (s.quiet > QUIET_FOR || s.since > LONGEST))
            getUp(i, s.rag);
          return;
        }
        s.t = Math.min(1, s.t + dt / RISE);
        const k1 = settle(s.t / KNEE_AT);
        const k2 = settle((s.t - KNEE_AT) / (1 - KNEE_AT));
        for (const name of NAMES) {
          const a = s.from.get(name);
          const b = s.kneel.get(name);
          const c = s.guard.get(name);
          if (a && b && c) person.bone(name).quaternion.copy(q.copy(a).slerp(b, k1).slerp(c, k2));
        }
        const root = person.bone("root");
        const rest = restHips[i] ?? root.position;
        root.quaternion.copy(s.rootFrom).slerp(restRoot[i] ?? root.quaternion, settle(s.t / 0.6));
        const kneelY = rest.y - KNEEL_DROP;
        root.position.set(
          THREE.MathUtils.lerp(s.hipsFrom.x, rest.x, k1),
          THREE.MathUtils.lerp(THREE.MathUtils.lerp(s.hipsFrom.y, kneelY, k1), rest.y, k2),
          THREE.MathUtils.lerp(s.hipsFrom.z, rest.z, k1),
        );
        if (s.t >= 1) {
          states[i] = null;
          f.down = 0;
          person.rest();
          root.position.copy(rest);
        }
      });
    },
    reset() {
      states.forEach((s, i) => {
        if (s?.kind === "flying") s.rag.remove();
        states[i] = null;
        const person = people[i];
        if (!person) return;
        person.rest();
        person.bone("root").position.copy(restHips[i] ?? person.bone("root").position);
      });
    },
  };
}

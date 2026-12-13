import type * as THREE from "three";
import { settle } from "../core/ease";
import { fallen } from "./depth";
import { LONG } from "./head-size";
import { between, clearLimb, type Limb, vec } from "./limb";
import type { Shape } from "./shape";
import type { Thing } from "./thing";
import { throwsBy, tossed } from "./throws";
import { BAR, duelAt } from "./time";
import { pointOn } from "./wall";

export type Gesture = {
  readonly limb: Limb;
  readonly item: Thing | null;
  readonly since: number;
  readonly taken: number;
  readonly angle: number;
  readonly source: { readonly at: THREE.Vector3; readonly item: Thing } | null;
};

type Place = readonly [number, number, number];
type Poses = {
  readonly rest: Place;
  readonly thrown: Place;
  readonly after: Place;
  readonly wound: Place;
  readonly bulb: Place;
};

const CALM: Poses = {
  rest: [5.2, -3.4, 1.2],
  thrown: [3, -0.6, 4.8],
  after: [2.2, -3.6, 3.6],
  wound: [5.9, 2.8, -0.9],
  bulb: [2.55, 1.25, 0.5],
};
const QUICK: Poses = { ...CALM, after: [3.4, -1.6, 3.6], wound: [4.6, -0.2, 1.6] };
const LITTLE: Poses = {
  rest: [2.6, -1.9, 0.7],
  thrown: [0.6, -0.4, 2.3],
  after: [0.9, -1.8, 1.9],
  wound: [3, 1.2, -0.8],
  bulb: [1.3, -1.9, 0.6],
};

function tempoOf(arm: number, t: number) {
  const line = throwsBy[arm] ?? [];
  const found = line.findIndex((o) => tossed(o) > t);
  const i = found < 0 ? line.length : found;
  const next = line[i];
  const last = line[i - 1];
  const gap = next && last ? tossed(next) - tossed(last) : 99;
  return {
    next,
    since: last ? t - tossed(last) : 99,
    left: next ? tossed(next) - t : 99,
    lead: Math.min(1.05, gap * 0.8),
    quick: gap < 0.6 || arm === 2,
  };
}

export function gesture(arm: number, t: number, shape: Shape, base: THREE.Vector3): Gesture {
  const m = arm === 0 ? -1 : 1;
  const small = arm === 2;
  const { next, since, left, lead, quick } = tempoOf(arm, t);
  const tight = arm === 0 ? 1 - 0.3 * duelAt(t / BAR) : 1;
  const poses = small ? LITTLE : quick ? QUICK : CALM;
  const put = ([x, y, z]: Place): THREE.Vector3 =>
    vec(base.x + (small ? x : m * x * tight), base.y + y, base.z + z);
  const shoulder = small
    ? vec(base.x + 1.5, base.y - 0.6, base.z - 0.1)
    : vec(base.x + m * 3.45, base.y - 0.85, base.z - 0.1);
  const pole = small ? vec(0.7, -0.4, -0.4) : vec(m * -0.7, -1, 0.5);
  const angle = m > 0 ? -0.36 : Math.PI + 0.36;
  const dug = next && !quick && next.model !== "ball" ? next : null;
  const flesh = dug ? pointOn(shape, angle, base.z - 0.6) : null;
  const taking = quick ? 0 : 0.42;
  const winding = quick ? 0.6 : 0.76;
  const when = next ? tossed(next) - lead * (1 - taking) : 0;
  const calm =
    since < 0.1
      ? between(put(poses.thrown), put(poses.after), settle(since / 0.1))
      : between(put(poses.after), put(poses.rest), settle((since - 0.1) / 0.35));
  const pick = flesh ? vec(flesh.x * 0.95, flesh.y * 0.95, flesh.z) : put(poses.bulb);
  const u = next ? 1 - left / lead : -1;
  const handAt = (): THREE.Vector3 => {
    if (u < 0) return calm;
    if (u < taking) return between(calm, pick, settle(u / taking));
    if (u < winding)
      return between(
        quick ? calm : pick,
        put(poses.wound),
        settle((u - taking) / (winding - taking)),
      );
    return between(put(poses.wound), put(poses.thrown), ((u - winding) / (1 - winding)) ** 2);
  };
  const gone = dug ? t - when : 99;
  const source =
    dug && flesh && Math.abs(gone) < 0.45
      ? { at: vec(flesh.x, flesh.y, flesh.z + fallen(t) - fallen(when)), item: dug }
      : null;
  return {
    limb: clearLimb(shoulder, handAt(), small ? LONG.small : LONG.throw, pole, shape),
    item: next && u >= taking ? next : null,
    since,
    taken: gone,
    angle,
    source,
  };
}

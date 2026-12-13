import type * as THREE from "three";
import { smoothstep } from "../core/ease";
import { fallen } from "./depth";
import { LONG } from "./head-size";
import { type Limb, vec } from "./limb";
import { things } from "./score";
import type { Shape } from "./shape";
import { PLANE, type Thing } from "./thing";
import { pointOn } from "./wall";

const RISE = 1.5;
export const LOCK = 0.86;

export type Pincer = {
  readonly limb: Limb;
  readonly open: number;
  readonly out: number;
  readonly root: THREE.Vector3;
  readonly hole: number;
  readonly bulge: number;
};

export const pincers: readonly Thing[] = things.filter((o) => o.kind === "hand");

export function stirs(o: Thing, t: number): boolean {
  return t > o.pass - RISE - 0.6 && t < o.pass + 0.5;
}

export function tipOf(root: THREE.Vector3, o: Thing): THREE.Vector3 {
  const along = vec(o.x - root.x, o.y - root.y, 0);
  const far = along.length() || 1;
  return root.clone().addScaledVector(along, Math.min(far + 0.25, LONG.pin * 1.95) / far);
}

export function pincer(o: Thing, t: number, shape: Shape): Pincer {
  const left = o.pass - t;
  const z = PLANE + fallen(t) - fallen(o.pass);
  const flesh = pointOn(shape, o.angle, z);
  const root = vec(flesh.x, flesh.y, z);
  const out = smoothstep(RISE, RISE - 0.4, left);
  const wind = smoothstep(LOCK, LOCK - 0.3, left);
  const snap = Math.min(1, Math.max(0, (0.34 - left) / 0.34)) ** 2.2;
  const back = smoothstep(0.06, 0.4, -left);
  const along = tipOf(root, o).sub(root);
  const far = along.length();
  along.multiplyScalar(1 / far);
  const shiver = 0.07 * Math.sin(t * 31 + o.id) * out * (1 - snap);
  const wait = out * (2.6 - 0.8 * wind) + shiver - 0.6 * (1 - out);
  const tip = root.clone().addScaledVector(along, wait + (far - wait) * snap * (1 - back));
  const bend = tip.clone().addScaledVector(along, -LONG.pin);
  const from = bend.clone().addScaledVector(along, -LONG.pin);
  const swell = smoothstep(RISE + 0.6, RISE + 0.1, left);
  return {
    limb: { from, bend, to: tip },
    open: left > 0.03 ? 0.25 + 0.75 * out : 0,
    out,
    root,
    hole: 0.95 * smoothstep(RISE + 0.12, RISE - 0.1, left),
    bulge: 0.9 * swell * (1 - smoothstep(RISE + 0.1, RISE - 0.15, left)),
  };
}

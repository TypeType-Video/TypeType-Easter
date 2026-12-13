import type * as THREE from "three";
import { clamp01, smoothstep } from "../core/ease";
import { drift, mouth } from "./depth";
import { gesture } from "./gesture";
import { headAt, littleAt } from "./lamp-pose";
import { vec } from "./limb";
import { shapeAt } from "./shape";
import { PLANE, SIGHT, type Thing } from "./thing";
import { armOf, tossed } from "./throws";
import { pointOn } from "./wall";

export type Spot = { x: number; y: number; z: number; k: number };

const released = new Map<number, THREE.Vector3>();

function releaseOf(o: Thing): THREE.Vector3 {
  const t = tossed(o) - 1e-4;
  const head = headAt(t);
  const arm = armOf.get(o.id) ?? 0;
  const base = arm === 2 ? littleAt(t, head) : vec(head.x, head.y, head.z);
  return gesture(arm, t, shapeAt(t), base)
    .limb.to.clone()
    .add(vec(0, 0, 0.35));
}

function start(o: Thing): THREE.Vector3 {
  const known = released.get(o.id);
  if (known) return known;
  const made = releaseOf(o);
  released.set(o.id, made);
  return made;
}

function formed(o: Thing, from: THREE.Vector3): readonly [number, number, number] {
  if (!o.who) return [o.x, o.y, from.z + Math.min(3.4, (PLANE - from.z) * 0.3)];
  const turn = o.id * 2.399;
  return [
    from.x * 0.6 + Math.cos(turn) * 1.3,
    from.y * 0.6 + 0.5 + Math.sin(turn) * 1.3,
    from.z + 1.6,
  ];
}

function hanging(o: Thing, t: number, out: Spot): Spot {
  const far = mouth(t);
  const side = o.x * o.x + o.y * o.y < 0.01 ? o.angle : 0;
  out.z = PLANE - 9 * (o.pass - drift(t));
  out.k = smoothstep(-far + 3.5, -far + 9, out.z);
  const flesh = pointOn(shapeAt(t), Math.atan2(o.y, o.x) + side, out.z);
  out.x = flesh.x * 1.15 * (1 - out.k) + o.x * out.k;
  out.y = flesh.y * 1.15 * (1 - out.k) + o.y * out.k;
  return out;
}

export function where(o: Thing, t: number, out: Spot): Spot {
  if (o.kind === "hang") return hanging(o, t, out);
  const from = start(o);
  const [x, y, z] = formed(o, from);
  const u = (t - o.fire + SIGHT) / SIGHT;
  if (u < 1) {
    const s = 1 - (1 - clamp01(u / 0.6)) ** 3;
    const back = Math.sin(Math.PI * clamp01((u - 0.72) / 0.28));
    out.x = from.x + (x - from.x) * s;
    out.y = from.y + (y - from.y) * s + 0.9 * Math.sin(Math.PI * s) * (1 - s);
    out.z = from.z + (z - from.z) * s - 0.9 * back;
    out.k = 0;
    return out;
  }
  const k = (t - o.fire) / o.flight;
  const s = k < 1 ? k * (0.5 + 0.5 * k) : 1 + (k - 1) * 1.5;
  out.x = x + (o.x - x) * s;
  out.y = y + (o.y - y) * s;
  out.z = z + (PLANE - z) * s;
  out.k = k;
  return out;
}

export function turnOf(o: Thing, t: number): number {
  if (o.model === "bed") return o.angle;
  if (!o.who) {
    const way = o.spin > 0.5 ? 1 : -1;
    return o.spin * 6.28 + (o.pass - t) * (1.6 + 1.6 * o.spin) * way;
  }
  const [x, y] = formed(o, start(o));
  const left = 1 - clamp01((t - o.fire + SIGHT) / (SIGHT * 0.6));
  return Math.atan2(o.y - y, o.x - x) - Math.PI / 2 + left * left * 12.57;
}

import { indices } from "../core/range";
import { BONES } from "./art";
import { hash } from "./hash";
import { vec } from "./limb";
import type { Moment } from "./moment";
import { type Spot, where } from "./path";
import { type Pincer, pincer, pincers, stirs } from "./pincer";
import { things } from "./score";
import type { Thing } from "./thing";
import { pointOn } from "./wall";
import type { Workshop } from "./workshop";

const SPURT = 1.48;

function spurt({ bits }: Workshop, o: Thing, { x, y, z }: Pincer["root"], age: number): void {
  for (const k of indices(0, 16)) {
    const r = hash(k + o.id);
    const angle = o.angle + (r - 0.5) * 0.9;
    const speed = 2 + 5 * hash(k + 9);
    bits.put(
      x - Math.cos(angle) * speed * age,
      y - Math.sin(angle) * speed * age - 7 * age * age,
      z + (hash(k + 4) - 0.3) * 4 * age,
      1 + 1.5 * r,
      0.6,
      0.06,
      0.06,
    );
  }
}

export function drawPincers(shop: Workshop, { t, shape }: Moment): void {
  for (const o of pincers) {
    if (!stirs(o, t)) continue;
    const p = pincer(o, t, shape);
    if (p.root.z > -0.4) continue;
    shop.grip(o.angle, p.root.z, -p.bulge, p.hole);
    if (p.out < 0.01) continue;
    const { bend, to } = p.limb;
    const risen = bend.clone().sub(p.root).dot(to.clone().sub(p.root)) > 0;
    shop.limb(p.limb, BONES.pin, BONES.pinLow, risen ? shop.knobs.pin : null);
    shop.grab(p.limb, shop.claws.pin, p.open);
    const age = t - (o.pass - SPURT);
    if (age > 0 && age < 0.5) spurt(shop, o, p.root, age);
  }
}

const hung = things.filter((o) => o.kind === "hang");
const spot: Spot = { x: 0, y: 0, z: 0, k: 0 };

function anchors(o: Thing): readonly number[] {
  if (Math.hypot(o.dx, o.dy) > 0.1) {
    const out = Math.atan2(o.dy, o.dx);
    return [out + 0.4, out - 0.55];
  }
  return [0, 1, 2].map((k) => o.angle + 0.5 + k * 2.09 + hash(o.id + k) * 0.5);
}

export function drawStrands(shop: Workshop, { t, shape }: Moment): void {
  for (const o of hung) {
    if (o.fire > t || o.pass < t - 0.3) continue;
    where(o, t, spot);
    if (spot.k < 0.02 || spot.z > -1) continue;
    const held = vec(spot.x, spot.y, spot.z - 0.05);
    for (const angle of anchors(o)) {
      const flesh = pointOn(shape, angle, spot.z - 0.8);
      shop.strand(vec(flesh.x * 1.22, flesh.y * 1.22, flesh.z), held);
    }
  }
}

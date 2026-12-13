import { smoothstep } from "../core/ease";
import { indices } from "../core/range";
import { BONES } from "./art";
import { climb, type Grip } from "./climb";
import type { Gesture } from "./gesture";
import { hash } from "./hash";
import type { Moment } from "./moment";
import { sameThrow } from "./throws";
import type { Workshop } from "./workshop";

function splash({ bits }: Workshop, side: 0 | 1, { limb, age }: Grip, t: number): void {
  const m = side ? 1 : -1;
  const { x, y, z } = limb.to;
  for (const k of indices(0, 10)) {
    const r = hash(k + side * 40 + Math.floor(t * 1.13));
    bits.put(
      x + (r - 0.5) * 6 * age - m * age * 5,
      y + (hash(k + 7) - 0.3) * 7 * age - 6 * age * age,
      z + age * 9 * hash(k + 3),
      1 + r,
      0.5,
      0.05,
      0.05,
    );
  }
}

export function drawClimb(shop: Workshop, m: Moment): void {
  for (const side of [0, 1] as const) {
    const grip = climb(side, m.t, m.shape, m.head);
    const { from, to } = grip.limb;
    shop.limb(grip.limb, BONES.climb, BONES.climbLow, shop.knobs.elbow);
    shop.cuts.put(shop.knobs.shoulder, from.x, from.y, m.head.z - 0.05, 0);
    shop.grab(grip.limb, shop.claws.climb, grip.held ? 0.2 : 0.9);
    if (!grip.held) continue;
    shop.grip(grip.angle, to.z, 0.7 * smoothstep(0, 0.06, grip.age), 0);
    if (grip.age < 0.35) splash(shop, side, grip, m.t);
  }
}

function dig(
  shop: Workshop,
  g: Gesture,
  side: number,
  hand: { x: number; y: number; z: number },
  t: number,
): void {
  if (!g.source) return;
  const { at, item } = g.source;
  const age = g.taken;
  const out = age >= 0;
  shop.grip(
    g.angle,
    at.z,
    out ? 0 : -0.5 * smoothstep(-0.4, 0, age),
    out ? 0.75 * smoothstep(0, 0.06, age) : 0,
  );
  if (!out) shop.hold(item, at.x * 0.985, at.y * 0.985, at.z, t);
  if (age <= 0 || age >= 0.4) return;
  const m = side ? 1 : -1;
  for (const k of indices(0, 12)) {
    const r = hash(k + side * 31 + Math.floor(t));
    shop.bits.put(
      hand.x + m * 0.6 + (r - 0.5) * 7 * age,
      hand.y + (hash(k + 5) - 0.4) * 7 * age - 8 * age * age,
      hand.z - 0.3 + 5 * age * r,
      1 + 1.4 * r,
      0.55,
      0.05,
      0.05,
    );
  }
}

export function drawWork(shop: Workshop, m: Moment, work: readonly Gesture[]): void {
  work.forEach((g, side) => {
    shop.limb(g.limb, BONES.throw, BONES.throwLow, shop.knobs.hand);
    shop.cuts.put(shop.knobs.elbow, g.limb.from.x, g.limb.from.y, m.head.z - 0.04, 0);
    const hand = shop.grab(g.limb, shop.claws.hand, g.since < 0.2 ? 1 : g.item ? 0.45 : 0.7);
    if (g.item) {
      shop.hold(g.item, hand.x, hand.y, hand.z);
      sameThrow(g.item).forEach((o, k) => {
        shop.hold(o, hand.x + (k ? -0.5 : 0.5), hand.y + 0.35, hand.z - 0.06 - k * 0.04, m.t);
      });
    }
    dig(shop, g, side, hand, m.t);
  });
}

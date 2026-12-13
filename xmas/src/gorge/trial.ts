import { smoothstep } from "../core/ease";
import { LOCK } from "./pincer";
import { clearance, freshPlayer, move, type Steer, strike } from "./player";
import { things } from "./score";
import { SIGHT, type Thing } from "./thing";
import { at, BAR } from "./time";

const SLICE = 0.009;
const PASSING = 0.16;
const WATCHED = 1.6;

export type Passing = { readonly side: number; readonly near: number };
export type Heard = { readonly hit: boolean; readonly passing: readonly Passing[] };

function aimedAt(o: Thing): number {
  return o.kind === "hang" ? o.pass - BAR * 1.35 : o.fire - SIGHT;
}

export function createTrial() {
  const me = freshPlayer();
  const settled = new Set<number>();
  const lines = new Map<number, Steer>();
  const state = { t: 0 };
  const within = (far: number): Steer => {
    const k = Math.min(1, far / (Math.hypot(me.x, me.y) || 1));
    return { x: me.x * k, y: me.y * k };
  };
  const follow = (o: Thing, t: number, dt: number): void => {
    const left = o.pass - t;
    if (left >= WATCHED || left <= LOCK) return;
    const spot = within(2.5);
    const k = 1 - Math.exp(-dt * 9);
    o.x += (spot.x - o.x) * k;
    o.y += (spot.y - o.y) * k;
  };
  const aim = (o: Thing, t: number): void => {
    if (!o.aimed || settled.has(o.id) || aimedAt(o) > t) return;
    settled.add(o.id);
    if (o.pass < t) return;
    const known = lines.get(o.line);
    const spot = known ?? within(o.kind === "hang" ? 2.4 : 2.8);
    if (!known) lines.set(o.line, spot);
    o.x = spot.x + o.dx;
    o.y = spot.y + o.dy;
  };
  const collide = (t: number): boolean => {
    const found = { hit: false };
    for (const o of things) {
      if (o.pass > t) break;
      if (o.passed) continue;
      o.passed = true;
      if (me.safe > 0 || clearance(o, me.x, me.y) > 0) continue;
      o.hit = true;
      found.hit = true;
      strike(me, o);
    }
    return found.hit;
  };
  const missed = (from: number, t: number): readonly Passing[] =>
    things
      .filter((o) => o.kind === "shell" || o.kind === "hand")
      .filter((o) => o.pass - PASSING > from && o.pass - PASSING <= t)
      .map((o) => ({ o, gap: clearance(o, me.x, me.y) }))
      .filter(({ gap }) => gap > 0)
      .map(({ o, gap }) => ({
        side: (o.kind === "hand" ? Math.cos(o.angle) * 0.7 : o.x - me.x) / 1.5,
        near: Math.max(0.25, 1 - gap / 2.2) * (o.r / 0.8),
      }));
  const step = (t: number, dt: number, steer: Steer): boolean => {
    move(me, steer, dt, 1 - smoothstep(at(66, 12), at(67, 6), t));
    for (const o of things)
      if (o.kind === "hand") follow(o, t, dt);
      else aim(o, t);
    return collide(t);
  };
  return {
    me,
    get t() {
      return state.t;
    },
    reset(t: number): void {
      Object.assign(me, freshPlayer());
      settled.clear();
      lines.clear();
      for (const o of things) {
        if (o.kind === "hand") Object.assign(o, { x: 0, y: 0 });
        o.hit = false;
        o.passed = o.pass <= t;
      }
      state.t = t;
    },
    advance(t: number, steer: () => Steer): Heard {
      const from = state.t;
      const slices = Math.max(1, Math.ceil((t - from) / SLICE));
      const dt = (t - from) / slices;
      const found = { hit: false };
      for (const k of Array(slices).keys())
        if (step(from + dt * (k + 1), dt, steer())) found.hit = true;
      state.t = t;
      return { hit: found.hit, passing: missed(from, t) };
    },
  };
}

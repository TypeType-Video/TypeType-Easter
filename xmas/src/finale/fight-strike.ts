import { rangeTo } from "../core/range";
import {
  type Blow,
  type Fighter,
  FLOOR,
  ground,
  type Height,
  MOVES,
  type Pill,
  WALL,
} from "./fight-moves";
import { W } from "./flat";

const APART = 28;

export function shove(a: Fighter, b: Fighter): void {
  const gap = b.x - a.x;
  const near = Math.abs(gap);
  if (near >= APART || Math.abs(a.y - b.y) > 30) return;
  const push = (APART - near) / 2;
  const way = gap === 0 ? 1 : Math.sign(gap);
  a.x = Math.max(WALL, a.x - way * push);
  b.x = Math.min(W - WALL, b.x + way * push);
}

function lands(
  height: Height,
  b: Fighter,
  damage: number,
  way: number,
  push: number,
): Blow["kind"] {
  const guarded =
    b.blocking &&
    ground(b) &&
    !b.move &&
    b.stun === 0 &&
    (height === "low" ? b.crouch : height === "over" ? !b.crouch : true);
  if (guarded) {
    b.hp = Math.max(0, b.hp - damage * 0.1);
    b.guard = 0.2;
    b.vx = way * push * 0.8;
    return "guard";
  }
  b.hp = Math.max(0, b.hp - damage);
  b.stun = 0.34;
  b.move = null;
  b.vx = way * push;
  if (height === "low" || b.hp === 0) b.down = b.hp === 0 ? 0 : 0.8;
  return "hit";
}

export function strike(a: Fighter, b: Fighter, force = 1): Blow | null {
  if (!a.move || a.landed || a.move === "throw" || b.down > 0 || b.hp <= 0) return null;
  const s = MOVES[a.move];
  if (a.t < s.start || a.t > s.start + s.active) return null;
  const ahead = (b.x - a.x) * a.facing;
  if (ahead <= 0 || ahead > s.reach + 8) return null;
  const height = s.height === "low" ? 3 : s.height === "mid" ? 22 : s.height === "high" ? 36 : 30;
  const top = FLOOR - b.y + (b.crouch ? 34 : 50);
  const bottom = FLOOR - b.y;
  const lift = FLOOR - a.y + height;
  if (lift > top || lift < bottom) return null;
  a.landed = true;
  const kind = lands(s.height, b, s.damage * force, a.facing, s.push);
  return {
    at: a.x + a.facing * Math.min(ahead, s.reach),
    height: a.y - height,
    kind,
    strength: s.damage / 11,
    on: b,
    way: a.facing,
  };
}

const cracked: boolean[] = [];

function crack(pills: readonly Pill[]): void {
  cracked.length = 0;
  for (const a of pills) {
    const near = pills.some((b) => a.owner !== b.owner && Math.abs(a.x - b.x) < 8);
    cracked.push(near);
  }
}

function hitBy(p: Pill, fighters: readonly Fighter[], blows: Blow[]): boolean {
  for (const f of fighters) {
    if (f === p.owner || f.hp <= 0 || f.down > 0 || Math.abs(f.x - p.x) > 10 || FLOOR - f.y > 14)
      continue;
    blows.push({
      at: p.x,
      height: FLOOR - 12,
      kind: lands("mid", f, MOVES.throw.damage, Math.sign(p.vx), MOVES.throw.push),
      strength: 0.9,
      on: f,
      way: Math.sign(p.vx) || 1,
    });
    return true;
  }
  return false;
}

export function roll(pills: Pill[], fighters: readonly Fighter[], dt: number, blows: Blow[]): void {
  if (pills.length === 0) return;
  crack(pills);
  for (const i of rangeTo(pills.length - 1, 0, -1)) {
    const p = pills[i];
    if (!p) continue;
    p.x += p.vx * dt;
    p.spin += dt * 16;
    const gone = cracked[i] === true || p.x < -10 || p.x > W + 10;
    if (gone || hitBy(p, fighters, blows)) pills.splice(i, 1);
  }
}

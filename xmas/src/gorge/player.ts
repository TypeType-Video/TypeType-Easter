import { createKeys, DOWN, LEFT, RIGHT, UP } from "../finale/keys";
import { gentle } from "../mercy";
import { UNDYING } from "../undying";
import { vec } from "./limb";
import { tipOf } from "./pincer";
import { FIELD, PLANE, type Thing } from "./thing";

const BODY = 0.3;
const TOP = 5.4;
const PUSH = 46;
const REST = 1.3;
const WOUND = { fold: 0.3, hand: 0.34, shell: 0.26, hang: 0.26 } as const;

export type Steer = { readonly x: number; readonly y: number };

export type Player = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kx: number;
  ky: number;
  safe: number;
  hurt: number;
  life: number;
  calm: number;
};

export function freshPlayer(): Player {
  return { x: 0, y: 0, vx: 0, vy: 0, kx: 0, ky: 0, safe: 0, hurt: 0, life: 1, calm: 9 };
}

export function createHands(): () => Steer {
  const keys = createKeys();
  const held = (codes: readonly string[]): number => (keys.held(...codes) ? 1 : 0);
  return () => ({ x: held(RIGHT) - held(LEFT), y: held(UP) - held(DOWN) });
}

export function clearance(o: Thing, x: number, y: number): number {
  if (o.kind === "fold") return o.r * 0.94 - Math.hypot(x - o.x, y - o.y) - BODY;
  if (o.kind === "hand") {
    const root = vec(Math.cos(o.angle) * 5.2, Math.sin(o.angle) * 5.2, PLANE);
    const tip = tipOf(root, o);
    const dx = root.x - tip.x;
    const dy = root.y - tip.y;
    const along = ((x - tip.x) * dx + (y - tip.y) * dy) / (dx * dx + dy * dy);
    const k = Math.min(1, Math.max(0, along));
    return Math.hypot(x - tip.x - dx * k, y - tip.y - dy * k) - o.r - BODY;
  }
  const c = Math.cos(o.angle);
  const s = Math.sin(o.angle);
  const dx = x - o.x;
  const dy = y - o.y;
  const along = Math.max(-o.half, Math.min(o.half, dx * c + dy * s));
  return Math.hypot(dx - along * c, dy - along * s) - o.r - BODY;
}

export function move(me: Player, steer: Steer, dt: number, free: number): void {
  const n = Math.hypot(steer.x, steer.y) || 1;
  const push = PUSH * free * (me.hurt > 0.75 ? 0.2 : 1) * dt;
  const drag = Math.exp(-dt * 7.5);
  me.vx = (me.vx + (steer.x / n) * push) * drag;
  me.vy = (me.vy + (steer.y / n) * push) * drag;
  const slow = Math.min(1, TOP / (Math.hypot(me.vx, me.vy) || 1));
  me.vx *= slow;
  me.vy *= slow;
  const thrown = Math.exp(-dt * 3.2);
  me.kx *= thrown;
  me.ky *= thrown;
  const drawn = free < 1 ? Math.exp(-dt * 7 * (1 - free)) : 1;
  const x = (me.x + (me.vx + me.kx) * dt) * drawn;
  const y = (me.y + (me.vy + me.ky) * dt) * drawn;
  const inside = Math.min(1, FIELD / (Math.hypot(x, y) || 1));
  me.x = x * inside;
  me.y = y * inside;
  me.safe = Math.max(0, me.safe - dt);
  me.calm += dt;
  if (me.calm > REST && me.life > 0) me.life = Math.min(1, me.life + dt * 0.34);
  me.hurt = Math.max(0, me.hurt - dt * 1.6);
}

export function strike(me: Player, o: Thing): void {
  me.safe = gentle("fall") ? 1.8 : 0.9;
  me.hurt = 1;
  me.calm = 0;
  if (!UNDYING) me.life = Math.max(0, me.life - WOUND[o.kind]);
  const inward = o.kind === "fold" ? -1 : 1;
  const dx = o.kind === "hand" ? Math.cos(o.angle) : (me.x - o.x) * inward;
  const dy = o.kind === "hand" ? Math.sin(o.angle) : (me.y - o.y) * inward;
  const n = Math.hypot(dx, dy) || 1;
  me.kx = (dx / n) * 5;
  me.ky = (dy / n) * 5;
}

import {
  FAR,
  type Fighter,
  FLOOR,
  GRAVITY,
  ground,
  JUMP,
  MOVES,
  type Move,
  type Pad,
  type Pill,
  RUN,
  WALK,
  WALL,
} from "./fight-moves";
import { W } from "./flat";

function start(f: Fighter, move: Move): void {
  f.move = move;
  f.t = 0;
  f.landed = false;
  if (move !== "air") f.vx = 0;
}

function physics(f: Fighter, dt: number): void {
  const flying = !ground(f) || f.vy < 0;
  f.x += f.vx * dt;
  if (flying) {
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y >= FLOOR) {
      f.y = FLOOR;
      f.vy = 0;
      f.vx = 0;
      if (f.move === "air") f.move = null;
    }
  } else if (f.stun > 0 || f.guard > 0 || f.down > 0 || f.hp <= 0) f.vx *= 1 - Math.min(1, 6 * dt);
  f.x = Math.max(WALL, Math.min(W - WALL, f.x));
}

export function act(f: Fighter, pad: Pad, foe: Fighter, pills: Pill[], dt: number): boolean {
  f.cool = Math.max(0, f.cool - dt);
  f.stun = Math.max(0, f.stun - dt);
  f.guard = Math.max(0, f.guard - dt);
  f.down = Math.max(0, f.down - dt);
  const free = f.hp > 0 && f.stun === 0 && f.guard === 0 && f.down === 0;
  const swung = free ? decide(f, pad, foe, pills, dt) : false;
  if (!free && f.hp > 0 && f.move !== "air") f.move = null;
  if (Math.abs(f.vx) > 1 && ground(f)) f.walk += (dt * 10 * Math.abs(f.vx)) / WALK;
  physics(f, dt);
  return swung;
}

function advance(f: Fighter, pills: Pill[], dt: number): void {
  if (!f.move) return;
  f.t += dt;
  const s = MOVES[f.move];
  if (f.move === "throw" && !f.landed && f.t >= s.start) {
    f.landed = true;
    f.cool = 1.5;
    pills.push({ x: f.x + f.facing * 14, vx: f.facing * 150, owner: f, spin: 0 });
  }
  if (f.move !== "air" && f.t >= s.start + s.active + s.recover) f.move = null;
}

function decide(f: Fighter, pad: Pad, foe: Fighter, pills: Pill[], dt: number): boolean {
  advance(f, pills, dt);
  if (f.move) return false;
  const onFloor = ground(f) && f.vy === 0;
  if (onFloor) f.facing = foe.x >= f.x ? 1 : -1;
  const back = f.facing > 0 ? pad.left : pad.right;
  const ahead = f.facing > 0 ? pad.right : pad.left;
  if (!onFloor) {
    if (!pad.punch && !pad.kick) return false;
    start(f, "air");
    return true;
  }
  f.crouch = pad.down;
  f.blocking = back;
  if (pad.punch) start(f, "punch");
  else if (pad.kick) start(f, pad.down ? "sweep" : "kick");
  else if (pad.special && f.cool === 0) start(f, "throw");
  else if (pad.up && !pad.down) {
    f.vy = -JUMP;
    f.vx = (ahead ? 1 : back ? -1 : 0) * f.facing * 100;
    f.crouch = false;
    f.blocking = false;
  } else
    f.vx = f.crouch
      ? 0
      : (ahead ? WALK * (Math.abs(foe.x - f.x) > FAR ? RUN : 1) : back ? -WALK * 0.8 : 0) *
        f.facing;
  if (f.move === "sweep") f.crouch = true;
  if (f.move) f.blocking = false;
  return f.move !== null;
}

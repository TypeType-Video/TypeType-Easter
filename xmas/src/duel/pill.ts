import { DOWN, LEFT, RIGHT, UP } from "../finale/keys";
import { gentle } from "../mercy";
import { UNDYING } from "../undying";
import { C, drawPill } from "./paint";
import { at } from "./score";
import { burst, type Threat, type World } from "./world";

const SPEED = 104;
const GRAVITY = 560;
const JUMP = 196;
const CUT = 60;
const SAFE = 0.95;
const JUMPS = [...UP, ...DOWN, "Space"];

export function heavyAt(t: number): number {
  if (t >= at(13, 8) && t < at(14)) return -1;
  const down = (t >= at(12) && t < at(16)) || (t >= at(34) && t < at(36));
  return down ? 1 : 0;
}

function away(threat: Threat, x: number, y: number): number {
  if (threat.kind === "block") {
    const dx = Math.max(threat.x - x, 0, x - threat.x - threat.w);
    const dy = Math.max(threat.y - y, 0, y - threat.y - threat.h);
    return Math.hypot(dx, dy) - 1.2;
  }
  const c = Math.cos(threat.angle);
  const s = Math.sin(threat.angle);
  const along = (x - threat.x) * c + (y - threat.y) * s;
  const aside = Math.abs((y - threat.y) * c - (x - threat.x) * s);
  if (threat.kind === "beam") return along < 0 ? 99 : aside - threat.wide / 2 - 1;
  return Math.hypot(Math.max(0, Math.abs(along) - threat.long + 2), aside) - 3;
}

function fall(w: World): void {
  const { pill, box, keys, dt, heavy, trays } = w;
  const floor = heavy > 0 ? box.y + box.h - 4 : box.y + 4;
  const under = trays.find(
    (tray) =>
      heavy > 0 &&
      pill.vy >= 0 &&
      Math.abs(pill.x - tray.x - tray.w / 2) < tray.w / 2 + 2 &&
      pill.y <= tray.y - 1 &&
      pill.y + pill.vy * dt + 4 >= tray.y,
  );
  const ground = under ? under.y - 3 : floor;
  const stands = (pill.y + pill.vy * dt - ground) * heavy >= -0.6 && pill.vy * heavy >= 0;
  if (stands) {
    pill.y = ground;
    pill.vy = 0;
    if (under) pill.x += under.speed * dt;
    if (keys.held(...JUMPS)) {
      pill.vy = -JUMP * heavy;
      w.noises.play("saut", 0.6);
    }
  } else if (!keys.held(...JUMPS) && pill.vy * heavy < -CUT) pill.vy = -CUT * heavy;
  pill.vy += stands && pill.vy === 0 ? 0 : GRAVITY * heavy * dt;
  pill.y += pill.vy * dt;
}

export function movePill(w: World): void {
  const { keys, pill, box, dt } = w;
  const dx = (keys.held(...RIGHT) ? 1 : 0) - (keys.held(...LEFT) ? 1 : 0);
  const dy = (keys.held(...DOWN) ? 1 : 0) - (keys.held(...UP) ? 1 : 0);
  pill.x += dx * SPEED * dt;
  if (w.heavy !== 0) fall(w);
  else {
    pill.y += dy * SPEED * dt;
    pill.vy = 0;
  }
  pill.x = Math.max(box.x + 5, Math.min(box.x + box.w - 5, pill.x));
  pill.y = Math.max(box.y + 4, Math.min(box.y + box.h - 4, pill.y));
}

export function hurtPill(w: World): void {
  const { pill, threats } = w;
  w.hurt -= w.dt;
  if (w.hurt > 0 || !threats.some((threat) => away(threat, pill.x, pill.y) < 1)) return;
  w.hp = Math.max(UNDYING ? 1 : 0, w.hp - (gentle("duel") ? 2 : 3));
  w.hurt = SAFE;
  w.shake = Math.max(w.shake, 3);
  w.noises.play("blesse");
  burst(w, pill.x, pill.y, 10, C.r);
}

export function showPill({ p, pill, hurt, heavy, t }: World): void {
  if (hurt > 0 && Math.floor(t * 15) % 2) return;
  drawPill(p, pill.x, pill.y, heavy === 0 ? C.r : C.b);
}

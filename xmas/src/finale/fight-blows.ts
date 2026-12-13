import * as THREE from "three";
import { UNDYING } from "../undying";
import { PX } from "./fight-body";
import { act } from "./fight-fighter";
import { FLOOR, type Pad } from "./fight-moves";
import { roll, shove, strike } from "./fight-strike";
import { COMBO, type FightWorld, knock, worldX } from "./fight-world";
import { DOWN, LEFT, RIGHT, UP } from "./keys";

const TIRING = 22;
const struck = new THREE.Vector3();

function readPad(w: FightWorld, fighting: boolean, idle: Pad): Pad {
  if (!fighting) return idle;
  const { pad, keys } = w;
  pad.left = keys.held(...LEFT);
  pad.right = keys.held(...RIGHT);
  pad.up = keys.held(...UP);
  pad.down = keys.held(...DOWN);
  pad.punch = keys.tapped("KeyJ");
  pad.kick = keys.tapped("KeyK");
  pad.special = keys.tapped("KeyL");
  return pad;
}

function land(w: FightWorld): void {
  const { blows, fx, sfx, cries, you, faces, lastHit, live } = w;
  for (const b of blows) {
    struck.set(worldX(b.at), (FLOOR - b.height) / PX, 0.3);
    const out = b.on.hp <= 0;
    const guarded = b.kind === "guard" && !out;
    fx.blow(struck, b.way, b.strength, guarded);
    w.room.cheer(guarded ? 0.35 : 0.6 + 0.4 * b.strength);
    if (guarded) {
      sfx.guard();
      continue;
    }
    sfx.hit(b.strength);
    cries.punch(b.strength);
    const i = b.on === you ? 0 : 1;
    faces[i]?.hurt(0.5 + 0.5 * b.strength);
    if (out || b.strength > 0.6 || live.clock - (lastHit[i] ?? -9) < COMBO)
      knock(w, i, b.way, b.strength, out);
    lastHit[i] = live.clock;
  }
}

export function exchange(w: FightWorld, dt: number, fighting: boolean, idle: Pad): void {
  const { you, him, pills, brain, sfx, cries, blows, fighters, live } = w;
  const pad = readPad(w, fighting, idle);
  const thought = fighting ? brain.think(him, you, pills, dt) : idle;
  const swung = act(you, pad, him, pills, dt);
  const answered = act(him, thought, you, pills, dt);
  if (swung && you.move) cries.attack(0, you.move);
  if (answered && him.move) cries.attack(1, him.move);
  if (answered || swung) sfx.swing();
  shove(you, him);
  blows.length = 0;
  const mine = strike(you, him, 1 + live.clock / TIRING);
  if (mine) blows.push(mine);
  const his = strike(him, you);
  if (his) blows.push(his);
  roll(pills, fighters, dt, blows);
  if (UNDYING) you.hp = Math.max(1, you.hp);
  land(w);
  w.keys.frame();
}

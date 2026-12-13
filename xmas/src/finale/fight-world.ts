import * as THREE from "three";
import { NEARLY } from "../nearly";
import type { Brain } from "./fight-ai";
import { type FightBody, PX } from "./fight-body";
import type { FightCries } from "./fight-cries";
import type { Face } from "./fight-face";
import type { HitFx } from "./fight-hit";
import type { Limbs } from "./fight-limp";
import { type Blow, type Fighter, type Pad, type Pill, place } from "./fight-moves";
import type { FightPhysics } from "./fight-physics";
import type { Room } from "./fight-room";
import { W } from "./flat";
import type { Keys } from "./keys";
import type { Sfx } from "./sfx";

const AGAIN = 3;
export const ROUNDS = 1;
export const CHIEF_HP = 42;
const NEARLY_HP = 18;
export const COMBO = 0.8;
export const REACH = 6;

type FightLive = {
  time: number;
  clock: number;
  lost: number;
  ko: number;
  round: number;
  open: number;
  ended: number;
  up: number;
};

export type FightWorld = {
  readonly camera: THREE.PerspectiveCamera;
  readonly room: Room;
  readonly physics: FightPhysics;
  readonly bodies: readonly FightBody[];
  readonly keys: Keys;
  readonly you: Fighter;
  readonly him: Fighter;
  readonly fighters: Fighter[];
  readonly pills: Pill[];
  readonly brain: Brain;
  readonly pillPool: readonly THREE.Mesh[];
  readonly fx: HitFx;
  readonly live: FightLive;
  readonly limbs: Limbs;
  readonly faces: readonly Face[];
  readonly lastHit: number[];
  readonly held: THREE.Vector3;
  readonly pad: Pad;
  readonly blows: Blow[];
  readonly sfx: Sfx;
  readonly cries: FightCries;
};

const thrown = new THREE.Vector3();
const spin = new THREE.Vector3();

export const FRESH_FIGHT = {
  time: 0,
  clock: 0,
  lost: -1,
  ko: -1,
  round: 1,
  open: 0,
  ended: 0,
  up: 0,
} as const;

export function pillMeshes(scene: THREE.Scene): THREE.Mesh[] {
  const pill = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.06, 0.1, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0xe23b5a, roughness: 0.4 }),
  );
  const pool = [0, 1, 2, 3].map(() => pill.clone());
  for (const p of pool) scene.add(p);
  return pool;
}

export function worldX(x: number): number {
  return (x - W / 2) / PX;
}

export function idlePad(): Pad {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    punch: false,
    kick: false,
    special: false,
  };
}

export function knock(w: FightWorld, i: number, way: number, strength: number, out: boolean): void {
  const { limbs, faces, sfx, cries, fx } = w;
  const s = out ? 1.25 : strength;
  thrown.set(way * (2.5 + 11 * s * s), 2 + 6 * s, -(0.3 + Math.random() * 1.4));
  spin.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, -way * (6 + 12 * s));
  limbs.knock(i, thrown, spin, out);
  faces[i]?.hurt(1);
  if (!out) sfx.oof(Math.min(1, 0.5 + s / 2));
  else {
    fx.knockOut();
    cries.out(i === 0 ? 0 : 1);
    if (i === 1) sfx.ring();
  }
}

export function startFight(w: FightWorld): void {
  const { you, him, pills, limbs, physics, fx, lastHit, live, room } = w;
  place(you, W / 2 - 70);
  place(him, W / 2 + 70);
  him.hp = NEARLY === "fight" ? NEARLY_HP : CHIEF_HP;
  you.facing = 1;
  him.facing = -1;
  pills.length = 0;
  limbs.reset();
  physics.reset();
  fx.reset();
  lastHit.fill(-9);
  live.clock = 0;
  live.lost = -1;
  live.ko = -1;
  live.open = 0;
  live.up = 0;
  live.ended = 0;
  room.reset();
}

export function judgeRound(w: FightWorld, dt: number): { ended: number; last: boolean } {
  const { live, him } = w;
  if (him.hp <= 0 && live.ko < 0) live.ko = live.clock;
  const ended = live.lost >= 0 ? live.lost : live.ko;
  const last = live.round >= ROUNDS;
  if (ended >= 0 && last) live.ended += dt;
  if (ended >= 0 && !last && live.clock - ended > AGAIN) {
    live.round += 1;
    startFight(w);
  }
  return { ended, last };
}

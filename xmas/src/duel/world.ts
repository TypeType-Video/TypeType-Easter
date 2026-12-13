import { indices } from "../core/range";
import type { Flat } from "../finale/flat";
import type { Keys } from "../finale/keys";
import { type Box, FIRST } from "./box";
import type { Noise, Noises } from "./noise";
import type { Paint } from "./paint";
import { C } from "./paint";
import { ACTS, type Act } from "./score";

export const HP = 20;

type Spot = { readonly x: number; readonly y: number };
export type Threat =
  | { readonly kind: "blade"; x: number; y: number; angle: number; long: number }
  | ({ readonly kind: "block" } & Box)
  | { readonly kind: "beam"; x: number; y: number; angle: number; wide: number };
type Tray = { readonly x: number; readonly y: number; readonly w: number; readonly speed: number };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; color: string };
export type Hit = { readonly at: number; readonly aim: number; readonly landed: boolean };

export type World = {
  readonly flat: Flat;
  readonly p: Paint;
  readonly keys: Keys;
  readonly noises: Noises;
  readonly box: Box;
  readonly pill: { x: number; y: number; vy: number };
  readonly threats: Threat[];
  readonly trays: Tray[];
  readonly over: (() => void)[];
  readonly sparks: Spark[];
  readonly locks: Map<string, Spot>;
  readonly heard: Set<string>;
  readonly hits: (Hit | undefined)[];
  t: number;
  dt: number;
  act: Act;
  heavy: number;
  hp: number;
  hurt: number;
  shake: number;
};

export function createWorld(flat: Flat, p: Paint, keys: Keys, noises: Noises): World {
  const [act] = ACTS;
  if (!act) throw new Error("a duel needs an act");
  return {
    flat,
    p,
    keys,
    noises,
    box: { ...FIRST },
    pill: { x: 192, y: 160, vy: 0 },
    threats: [],
    trays: [],
    over: [],
    sparks: [],
    locks: new Map(),
    heard: new Set(),
    hits: [],
    t: 0,
    dt: 0,
    act,
    heavy: 0,
    hp: HP,
    hurt: 0,
    shake: 0,
  };
}

export function lock(w: World, key: string, from: Spot = w.pill): Spot {
  const known = w.locks.get(key);
  if (known) return known;
  const spot = { x: from.x, y: from.y };
  w.locks.set(key, spot);
  return spot;
}

export function cue(w: World, name: Noise, when: number, level = 1, pan = 0): void {
  const key = `${name}${when.toFixed(2)}`;
  if (w.t < when || w.t > when + 0.12 || w.heard.has(key)) return;
  w.heard.add(key);
  w.noises.play(name, level, pan);
}

export function jolt(w: World, when: number, force: number): void {
  const age = w.t - when;
  if (age >= 0 && age < 0.3) w.shake = Math.max(w.shake, force * (1 - age / 0.3));
}

export function burst(w: World, x: number, y: number, count: number, color: string = C.w): void {
  for (const _ of indices(0, count))
    w.sparks.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 150,
      vy: -Math.random() * 110,
      life: 0.35 + Math.random() * 0.5,
      color,
    });
}

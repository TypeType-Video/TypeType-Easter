import type * as THREE from "three";
import { smoothstep } from "../core/ease";
import { feet, mouth } from "./depth";
import { type Head, headAt, littleAt } from "./lamp-pose";
import { shots } from "./score";
import { type Shape, shapeAt } from "./shape";
import { BANG, BAR, duelAt, heartAt, lastBefore } from "./time";
import { sing } from "./voices";

type Pair = readonly [number, number];

export type Moment = {
  readonly t: number;
  readonly bar: number;
  readonly after: number;
  readonly far: number;
  readonly duel: number;
  readonly heart: number;
  readonly white: number;
  readonly inside: number;
  readonly beat: number;
  readonly thump: number;
  readonly pulse: number;
  readonly since: Pair;
  readonly next: Pair;
  readonly flare: Pair;
  readonly voice: Pair;
  readonly shape: Shape;
  readonly head: Head;
  readonly little: THREE.Vector3;
};

function timesOf(who: 0 | 1): readonly number[] {
  return [...new Set(shots.filter((shot) => shot.who === who).map((shot) => shot.t))];
}

const FIRED = [timesOf(0), timesOf(1)] as const;

function both(of: (who: 0 | 1) => number): Pair {
  return [of(0), of(1)];
}

export function shotsBefore(t: number, who: 0 | 1, count: number): readonly number[] {
  const list = FIRED[who];
  const found = list.findIndex((shot) => shot > t);
  const end = found < 0 ? list.length : found;
  return list.slice(Math.max(0, end - count), end).reverse();
}

export function momentAt(t: number): Moment {
  const bar = t / BAR;
  const after = t - BANG;
  const far = mouth(t);
  const heart = heartAt(bar);
  const foot = t - lastBefore(feet, t);
  const struck = foot < 1 ? Math.min(1, foot / 0.02) : 0;
  const since = both((who) => t - lastBefore(FIRED[who], t));
  const head = headAt(t);
  return {
    t,
    bar,
    after,
    far,
    duel: duelAt(bar),
    heart,
    white: smoothstep(51.8, 52.2, bar) * (1 - smoothstep(63.5, 64.5, bar)),
    inside: after < 0 ? smoothstep(1.5, -2.5, far) : 0,
    beat: foot < 1 ? Math.exp(-foot * 8.5) : 0,
    thump: struck * Math.exp(-foot * 4.2),
    pulse: heart * struck * Math.exp(-foot * (bar < 50 ? 4.6 : 3)),
    since,
    next: both((who) => (FIRED[who].find((shot) => shot > t) ?? 999) - t),
    flare: both((who) => (since[who] >= 0 && since[who] < 1.2 ? Math.exp(-since[who] * 7.5) : 0)),
    voice: both((who) => sing(t, who)),
    shape: shapeAt(t),
    head,
    little: littleAt(t, head),
  };
}

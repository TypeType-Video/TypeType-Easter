import { FINISH, HALF } from "./race-hall";
import type { Prop } from "./race-props";
import { clearLane, type Plan, type Racer } from "./race-racer";
import type { RaceWorld } from "./race-world";

const LEADS: readonly (readonly [number, number])[] = [
  [0.7, 4],
  [4.2, 3.2],
  [0.5, 4.5],
  [-2.8, 2.4],
  [0.8, 4.5],
  [5.4, 3.2],
];
const BESIDE = 1.12;
const WINDUP = 0.42;
const RAM = 0.45;
const RAISE = 0.6;
const SLAM = 6.4;
const HUNTS: readonly (readonly [number, number])[] = [
  [1, 0.17],
  [2, 0.38],
];
export const LAST_STRETCH = 130;
const SPRINT = 22.6;
const FREE = 45;
const FURY = 0.52;

type Mood = "ride" | "windup" | "ram" | "raise" | "dazed";

export type Chief = {
  mood: Mood;
  t: number;
  cool: number;
  side: -1 | 1;
  beat: number;
  hold: number;
  rage: number;
  pain: number;
  prey: Racer | null;
  hunted: number;
  arm: Prop | null;
  hook: number;
  first: boolean;
  volley: number;
};

export function freshChief(): Chief {
  return {
    mood: "ride",
    t: 0,
    cool: 0.9,
    side: -1,
    beat: 0,
    hold: 4,
    rage: 0,
    pain: 0,
    prey: null,
    hunted: 0,
    arm: null,
    hook: 6,
    first: false,
    volley: 0,
  };
}

export function turnMood(c: Chief, mood: Mood): void {
  c.mood = mood;
  c.t = 0;
}

function pickPrey(w: RaceWorld): void {
  const { chief: c, rivals, player } = w;
  if (c.prey && (c.prey.out || c.hunted > 5)) c.prey = null;
  if (c.prey) return;
  const gone = -player.z / FINISH;
  for (const [i, from] of HUNTS) {
    const r = rivals[i];
    if (!r || r.out || gone < from || c.hunted > 5) continue;
    c.prey = r;
    c.hunted = 0;
    return;
  }
}

function furious(w: RaceWorld): boolean {
  return -w.player.z / FINISH > FURY;
}

function attack(w: RaceWorld, me: Racer, foe: Racer, gap: number): void {
  const { chief: c, props, sfx } = w;
  const wide = Math.abs(foe.x - me.x);
  if (gap > -0.7 && gap < 1.5 && wide < 2.1 && wide > 0.6) {
    turnMood(c, "windup");
    return;
  }
  if (foe !== w.player || gap < 3.2 || gap > 9) return;
  c.arm = props.spare();
  if (!c.arm) return;
  c.volley = furious(w) ? 2 : 0;
  turnMood(c, "raise");
  sfx.swing();
}

function act(w: RaceWorld, me: Racer, foe: Racer, gap: number): void {
  const { chief: c, sfx, props } = w;
  if (c.mood === "dazed") {
    if (c.t > 0.85) turnMood(c, "ride");
    return;
  }
  if (c.mood === "windup" && c.t > WINDUP) {
    turnMood(c, "ram");
    me.shove = Math.sign(foe.x - me.x) * SLAM;
    sfx.swing();
  } else if (c.mood === "ram" && c.t > RAM) {
    turnMood(c, "ride");
    c.cool = Math.max(1.1, 2.4 - 0.35 * c.rage) * (furious(w) ? 0.6 : 1);
  } else if (c.mood === "raise" && c.t > RAISE) {
    if (c.arm) props.toss(c.arm, (foe.x - me.x) * 0.9, 2.6, -me.v + 8.5);
    c.arm = c.volley > 0 ? props.spare() : null;
    c.volley -= 1;
    turnMood(c, c.arm ? "raise" : "ride");
    c.cool = Math.max(1.3, 2.6 - 0.3 * c.rage);
    sfx.swing();
  } else if (c.mood === "ride" && c.cool <= 0) attack(w, me, foe, gap);
}

function pass(w: RaceWorld, me: Racer, gap: number): void {
  const { chief: c, player, state, sfx, song } = w;
  if (c.hook > 0 || gap > -1 || gap < -3 || Math.abs(me.x - player.x) > 1.5) return;
  c.hook = 9;
  player.v *= 0.72;
  me.v += 7;
  state.tug = 1;
  sfx.crash(0.6);
  song.choke("low");
}

function lead(w: RaceWorld, dt: number): number {
  const { chief: c } = w;
  c.hold -= dt;
  if (c.hold <= 0) {
    c.beat = (c.beat + 1) % LEADS.length;
    c.hold = LEADS[c.beat]?.[1] ?? 4;
  }
  return LEADS[c.beat]?.[0] ?? 1;
}

export function chiefPlan(w: RaceWorld, me: Racer, dt: number): Plan {
  const { chief: c, player, hazards, props, state } = w;
  c.t += dt;
  c.cool -= dt;
  c.hook -= dt;
  c.pain = Math.max(0, c.pain - dt * 0.9);
  if (c.prey) c.hunted += dt;
  pickPrey(w);
  const foe = c.prey ?? player;
  const gap = foe.z - me.z;
  const want = foe === player ? lead(w, dt) : 0.2;
  act(w, me, foe, gap);
  if (foe === player) pass(w, me, gap);
  if (Math.abs(gap) > 2) c.side = foe.x > 0.25 ? -1 : foe.x < -0.25 ? 1 : c.side;
  const near = Math.abs(gap) < 3.4;
  const wide = c.mood === "windup" ? BESIDE + 0.35 : BESIDE;
  const lane = near ? foe.x + c.side * wide : gap > 0 ? foe.x : foe.x + c.side * wide;
  const held = Math.max(-HALF + 0.5, Math.min(HALF - 0.5, lane));
  me.target = near ? held : clearLane(me, held, hazards, props.ahead(me.z, me.z - 16));
  const steer = c.mood === "ram" ? 0 : Math.max(-1, Math.min(1, (me.target - me.x) * 2.4));
  if (c.mood === "dazed") return { steer: 0, speed: Math.max(10, player.v * 0.72), boost: false };
  const last = -me.z > FINISH - LAST_STRETCH && !state.won && foe === player;
  me.gauge = 1;
  if (gap < -4.5 && me.wobble <= 0) me.v = Math.max(me.v, foe.v + Math.min(9, -gap * 0.9));
  if (last) {
    const close = FINISH + player.z > FREE ? Math.max(-3, Math.min(12, (0.6 - gap) * 1.2)) : 0;
    return { steer, speed: close === 0 ? SPRINT : player.v + close, boost: close > 2 };
  }
  const chase = foe.v + Math.max(-8, Math.min(11, (want - gap) * 1.7));
  return { steer, speed: Math.max(8, chase), boost: chase > 24 && chase > me.v + 1 };
}

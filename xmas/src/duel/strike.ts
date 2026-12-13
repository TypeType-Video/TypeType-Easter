import { clamp01, settle } from "../core/ease";
import { indices, rangeTo } from "../core/range";
import { C } from "./paint";
import { at, STEP, STRIKES, strikeAt } from "./score";
import { burst, type Hit, type World } from "./world";

const READY = 4 * STEP;
const SWEEP = { from: 6 * STEP, long: 17 * STEP } as const;
const LAND = 0.3;
const LAST = STRIKES.length - 1;
export const PRESS = ["Space", "Enter", "KeyJ", "KeyE", "KeyF"];

export type Strike = {
  readonly turn: number;
  readonly age: number;
  readonly hit: Hit | undefined;
  readonly since: number;
};

export function strikeOf(w: World): Strike | null {
  const turn = strikeAt(w.t);
  if (turn < 0) return null;
  const hit = w.hits[turn];
  return {
    turn,
    age: w.t - at(STRIKES[turn] ?? 0),
    hit,
    since: hit ? w.t - hit.at - LAND : -1,
  };
}

function sweepAt(age: number): number {
  return clamp01((age - SWEEP.from) / SWEEP.long);
}

function swing(w: World, turn: number, aim: number): void {
  w.hits[turn] = { at: w.t, aim, landed: turn === LAST };
  w.noises.play("frappe");
}

export function takeTurn(w: World): void {
  const strike = strikeOf(w);
  if (!strike) return;
  const { turn, age, hit, since } = strike;
  const key = `turn${turn}`;
  if (!w.heard.has(key)) {
    w.heard.add(key);
    w.noises.play("choix");
  }
  if (age > READY && !w.heard.has(`${key}ok`)) {
    w.heard.add(`${key}ok`);
    w.noises.play("valide");
  }
  const pressed = w.keys.tapped(...PRESS);
  if (!hit && age > SWEEP.from) {
    const k = sweepAt(age);
    if (pressed) swing(w, turn, 1 - Math.abs(k - 0.5) * 2);
    else if (k >= 1) swing(w, turn, 0);
  }
  if (!hit || since < 0 || w.heard.has(`${key}land`)) return;
  w.heard.add(`${key}land`);
  w.noises.play(hit.landed ? "touchee" : "rate", hit.landed ? 1 : 0.7);
  if (!hit.landed) return;
  w.shake = 8;
  burst(w, 192, 56, 40, C.w);
  burst(w, 192, 56, 20, C.r);
}

export function drawTarget(w: World, strike: Strike): void {
  const { p, box } = w;
  const { age, hit } = strike;
  const grow = settle((age - 0.2) / 0.25) * (1 - settle((age - 25 * STEP) / 0.25));
  if (grow <= 0) return;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const half = 22;
  for (const k of rangeTo(-half, half)) {
    const far = Math.abs(k) / half;
    const high = Math.round((box.h / 2 - 7) * Math.sqrt(1 - far * far * 0.97) * grow);
    const ink = far < 0.06 ? C.w : far < 0.2 ? C.g : far < 0.55 ? C.y : C.r;
    p.rect(cx + k * 6 - 1, cy - high, far < 0.2 ? 4 : 2, high * 2, ink);
    if (far >= 0.2) p.rect(cx + k * 6 - 1, cy - high * 0.45, 2, high * 0.9, C.k);
  }
  const k = hit ? sweepAt(hit.at - w.t + age) : sweepAt(age);
  if (age < SWEEP.from) return;
  const x = box.x + 4 + k * (box.w - 8);
  const lit = !hit || Math.floor(w.t * 18) % 2 === 0;
  p.rect(x - 4, box.y + 2, 8, box.h - 4, C.k);
  p.rect(x - 3, box.y + 3, 6, box.h - 6, lit ? C.w : C.k);
  p.rect(x - 1, box.y + 5, 2, box.h - 10, lit ? C.k : C.w);
}

export function drawSlash(w: World, x: number, y: number): void {
  const strike = strikeOf(w);
  if (!strike?.hit || (strike.hit.aim === 0 && !strike.hit.landed)) return;
  const k = (w.t - strike.hit.at) / LAND;
  if (k < 0 || k > 1.5) return;
  const { p } = w;
  const head = clamp01(k * 1.5);
  const tail = clamp01(k * 1.5 - 0.5);
  for (const n of indices(0, 40)) {
    const q = tail + ((head - tail) * n) / 40;
    const wide = Math.max(1, Math.round(7 * Math.sin(q * Math.PI)));
    const px = x + 46 - q * 92;
    const py = y - 44 + q * 88 + 10 * Math.sin(q * Math.PI);
    p.rect(px - wide / 2, py - wide / 2, wide, wide, strike.hit.landed ? C.r : C.w);
  }
}

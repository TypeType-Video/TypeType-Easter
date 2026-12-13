import { clamp01, settle } from "../core/ease";
import { indices } from "../core/range";
import { ray } from "./beams";
import { C } from "./paint";
import { at, BEAT, BULBS, STEP } from "./score";
import { burst, cue, jolt, type World } from "./world";

const WHEEL = { from: at(38), on: at(38, 4), turn: at(39), to: at(39, 12) } as const;
const LAST = { from: at(40), to: at(41, 6) } as const;
const GAP = 15;
const HITS = [0, 1, 2, 4, 5, 6] as const;

function wheelAngle(t: number): number {
  const age = t - WHEEL.from;
  const back = Math.max(0, t - WHEEL.turn);
  return 0.5 + 1.05 * age - 2.1 * (back - 0.18 * (1 - Math.exp(-back / 0.18)));
}

export function wheel(w: World): void {
  const { t, box, p, act } = w;
  if (t < WHEEL.from || t > WHEEL.to + 0.2) return;
  cue(w, "charge", WHEEL.from, 0.6);
  cue(w, "rayon", WHEEL.on, 0.7);
  cue(w, "rayon", WHEEL.turn, 0.6);
  const x = box.x + box.w / 2;
  const y = box.y + box.h / 2;
  const base = wheelAngle(t);
  const wide = 9 * settle((t - WHEEL.on) / 0.12) * (1 - settle((t - WHEEL.to) / 0.18));
  for (const k of [0, 1]) {
    const angle = base + k * Math.PI;
    if (wide > 2) ray(w, x, y, angle, wide);
    else p.line(x, y, x + Math.cos(angle) * 200, y + Math.sin(angle) * 200, act.accent);
    if (wide > 6) w.threats.push({ kind: "beam", x, y, angle, wide: wide - 2 });
  }
  p.ellipse(x, y, 7, 7, C.k);
  p.ellipse(x, y, 5, 5, C.w);
  p.ellipse(x, y, 2, 2, act.accent);
}

export function lastStand(w: World): void {
  const { t, box, p, act } = w;
  if (t < LAST.from || t > LAST.to + 0.5) return;
  const push = HITS.flatMap((s) => [at(40, s), at(40, 8 + s), at(41, s)]).filter((when) => {
    cue(w, "plaque", when, 0.35);
    jolt(w, when, 3);
    return t >= when && t < when + STEP;
  });
  const fade = 1 - clamp01((t - LAST.to) / 0.4) ** 0.5;
  const open = settle((t - LAST.from) / 0.1) * fade;
  const sway = 13 * Math.sin((t / BEAT) * Math.PI * 0.5);
  cue(w, "rayon", LAST.from, 0.9);
  w.over.push(() => {
    for (const side of [-1, 1]) {
      const near = GAP - (push.length > 0 ? 2 : 0) + side * sway;
      const edge = box.x + box.w / 2 + side * near;
      const wide = 60 * open;
      const x = side < 0 ? edge - wide : edge;
      if (wide < 2) continue;
      p.rect(x - 2, 0, wide + 4, 216, act.accent);
      const heart = wide * (0.5 + 0.08 * Math.sin(t * 60));
      p.rect(x + (wide - heart) / 2, 0, heart, 216, C.w);
    }
  });
  for (const side of [-1, 1]) {
    const edge = box.x + box.w / 2 + side * (GAP + side * sway);
    if (open > 0.8)
      w.threats.push({ kind: "block", x: side < 0 ? edge - 60 : edge, y: 0, w: 60, h: 216 });
  }
}

export function poppedAt(t: number): number {
  const age = t - at(BULBS);
  return age < 0 ? 0 : Math.min(8, 1 + Math.floor(age / (2 * STEP)));
}

export function popBulbs(w: World, spot: (n: number) => readonly [number, number]): void {
  for (const n of indices(0, 8)) {
    const when = at(BULBS, 2 * n);
    const age = w.t - when;
    if (age < 0 || age > 0.12 || w.heard.has(`bulb${n}`)) continue;
    w.heard.add(`bulb${n}`);
    const [x, y] = spot(n);
    burst(w, x, y, 16, n % 2 ? C.o : C.w);
    w.noises.play("ampoule", 0.9, -0.7 + 0.2 * n);
    w.shake = Math.max(w.shake, 3);
  }
}

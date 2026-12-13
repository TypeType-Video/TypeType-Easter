import { mix } from "../core/ease";
import { indices } from "../core/range";
import { bulbOf, drawBody, type Pose, RY } from "./body";
import { nightAt } from "./dark";
import { CALM, type Face } from "./face";
import { popBulbs, poppedAt } from "./finish";
import { drawHand, type Hand } from "./hands";
import { moodOf } from "./moods";
import { C } from "./paint";
import { at, BEAT, STRIKES } from "./score";
import { drawSlash, strikeOf } from "./strike";
import type { World } from "./world";

const HOME = { x: 192, y: 57 } as const;
const QUICK = 14;
const HAND: readonly [Hand, Hand] = [
  { x: 122, y: 88, open: 0.2, turn: Math.PI / 2 },
  { x: 262, y: 88, open: 0.2, turn: Math.PI / 2 },
];

type Smoke = { x: number; y: number; size: number; age: number; vx: number };

export type Foe = { draw(w: World): void; calm(): void };

function glide<T extends Record<string, number>>(now: T, want: Partial<T>, k: number): void {
  for (const key of Object.keys(now)) {
    const goal = want[key];
    if (goal !== undefined) Object.assign(now, { [key]: mix(now[key] ?? 0, goal, k) });
  }
}

export function createFoe(): Foe {
  const face: Face = { ...CALM };
  const hands: readonly [Hand, Hand] = [{ ...HAND[0] }, { ...HAND[1] }];
  const state = { away: 0, next: 0 };
  const smoke: Smoke[] = [];
  const steam = (w: World, x: number, y: number): void => {
    const heat = w.t < at(32) ? 0 : w.t < at(40) ? 0.35 : w.t < at(43) ? 1 : 0;
    state.next -= w.dt * heat * 26;
    if (heat > 0 && state.next < 0) {
      state.next = 1;
      const side = Math.random() < 0.5 ? -1 : 1;
      const from = x + side * (14 + Math.random() * 26);
      smoke.push({ x: from, y: y - RY + 4, size: 2 + Math.random() * 4, age: 0, vx: side * 9 });
    }
    for (const s of smoke) {
      s.age += w.dt;
      s.y -= w.dt * 34;
      s.x += s.vx * w.dt + Math.sin(s.age * 7 + s.size) * 0.3;
      const size = s.size * (0.6 + s.age);
      const ink = s.age < 0.5 ? "#9aa0a8" : s.age < 0.9 ? C.dim : C.faint;
      if (s.age < 1.3) w.p.ellipse(s.x, s.y, size, size * 0.8, ink);
    }
    while ((smoke[0]?.age ?? 0) > 1.4) smoke.shift();
  };
  return {
    calm() {
      Object.assign(face, CALM);
      smoke.length = 0;
    },
    draw(w) {
      const { p, t, dt } = w;
      const strike = strikeOf(w);
      const mood = moodOf(w, strike);
      const k = 1 - Math.exp(-dt * QUICK);
      glide(face, { ...CALM, ...mood.face }, k);
      glide(hands[0], { ...HAND[0], ...mood.left }, k);
      glide(hands[1], { ...HAND[1], ...mood.right }, k);
      state.away = mix(state.away, mood.away ?? 0, 1 - Math.exp(-dt * 24));
      const beat = (((t / BEAT) % 1) + 1) % 1;
      const bounce = Math.exp(-beat * 5);
      const hot = t > at(39, 12) && t < at(43) ? 1.6 : 0;
      const x =
        HOME.x + state.away + 5 * Math.sin((t / BEAT) * (Math.PI / 2)) + hot * Math.sin(t * 71);
      const y = HOME.y + 2 * bounce + hot * Math.cos(t * 63);
      const hurt = strike?.hit?.landed === true && strike.since >= 0;
      const pose: Pose = {
        x: Math.round(x),
        y: Math.round(y),
        squash: Math.round(1.6 * bounce - Math.abs(state.away - (mood.away ?? 0)) * 0.05),
        cracks: hurt || t >= at(STRIKES[3] + 2) ? 1 : 0,
        popped: poppedAt(t),
        lit: w.act.name === "rain" ? bounce : face.glow,
        accent: w.act.accent,
      };
      if (nightAt(t) > 0.4) {
        for (const side of [-1, 1]) {
          const ex = pose.x + side * 14 + face.lookX * 4;
          p.ellipse(ex, pose.y - 4, 3, 3, C.w);
          p.px(ex + Math.sign(face.lookX), pose.y - 4, C.k);
        }
        return;
      }
      steam(w, pose.x, pose.y);
      for (const n of indices(0, 2)) {
        const hand = hands[n === 0 ? 0 : 1];
        if (hand.y > -12) drawHand(p, { ...hand, y: hand.y + bounce }, n === 0 ? -1 : 1);
      }
      drawBody(p, pose, face);
      if (hands[1].x < 250 && hands[1].y < 84) drawHand(p, hands[1], 1);
      drawSlash(w, pose.x, pose.y);
      popBulbs(w, (n) => bulbOf(pose, n));
    },
  };
}

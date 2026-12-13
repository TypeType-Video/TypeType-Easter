import { clamp, clamp01, mix, settle } from "../core/ease";
import { t } from "../i18n";
import { type Answer, ASK, drawChoice, under, writeChoice } from "./ask";
import type { Box } from "./box";
import { drawHeart } from "./cures";
import { drawLife, ROOM, writeLife } from "./life";
import { drawLittle } from "./little";
import { COMES, HELP, TALKS } from "./lost-times";
import { movePill } from "./pill";
import { PRESS } from "./strike";
import { bubble, SPEED } from "./words";
import { HP, type World } from "./world";

export const PLENTY = 84328478237;
const SPOT = { x: 190, y: 46 } as const;
const HIDDEN = -50;
const DROP = { from: 1, to: 1.5 } as const;
const FILL = { from: 1.6, long: 2.6 } as const;
const ENDS: Readonly<Record<Answer, number>> = { yes: 5, no: 3.2 };
const LEAVING = 1;
const CLOSING = 0.6;

function given(since: number): number {
  const k = clamp01((since - FILL.from) / FILL.long);
  return k >= 1 ? PLENTY : Math.round(HP * (PLENTY / HP) ** (k ** 1.9));
}

function drawFriend(w: World, age: number, answer: Answer | null, since: number): void {
  if (age < COMES) return;
  const { p, pill } = w;
  const here = age - COMES;
  const landed = 1 - Math.exp(-here * 6) * Math.cos(here * 9);
  const gone = answer ? clamp01((since - ENDS[answer] + LEAVING) / 0.7) ** 2 : 0;
  const y = mix(HIDDEN, SPOT.y, landed * (1 - gone)) + Math.sin(age * 2.4) * 1.2;
  const x = SPOT.x + Math.sin(age * 1.7) * 2;
  const said = answer === "no" ? since : age - TALKS;
  const long = (answer === "no" ? t.refused : t.help).join("").length;
  const talking = said > 0 && said * SPEED < long;
  const gives = answer === "yes";
  const reach = gives ? settle((since - 0.3) / 0.6) * (1 - settle((since - 1.4) / 0.5)) : 0;
  const hand = {
    x: mix(x + 34, pill.x + 12, reach),
    y: mix(y + 22, Math.max(y + 22, pill.y - 34), reach),
    grip: gives && since > DROP.from ? 0 : 1,
  };
  const wink = (age * 0.45) % 1 < 0.045 ? 1 : 0;
  const open = talking ? 2 + 2 * Math.sin(age * 26) : 0;
  const lid = Math.max(wink, answer === "no" ? 0.42 : 0.16);
  drawLittle(p, { x, y, look: talking ? -0.1 : 0.7, lid, open, hand });
  const drop = gives ? clamp01((since - DROP.from) / (DROP.to - DROP.from)) ** 2 : 0;
  if (drop < 1)
    drawHeart(w, Math.round(mix(hand.x, pill.x, drop)), Math.round(mix(hand.y + 4, pill.y, drop)));
}

function closeBox({ box, pill }: World, next: Box, k: number): void {
  for (const side of ["x", "y", "w", "h"] as const)
    box[side] = Math.round(mix(ASK[side], next[side], k));
  pill.x = clamp(pill.x, box.x + 5, box.x + box.w - 5);
  pill.y = clamp(pill.y, box.y + 4, box.y + box.h - 4);
}

export type Help = {
  readonly accepted: boolean;
  start(): void;
  play(w: World, dt: number, age: number, next: Box): void;
  write(w: World, hi: CanvasRenderingContext2D, age: number): void;
  over(): boolean;
};

export function createHelp(): Help {
  const state: { answer: Answer | null; since: number; on: Answer | null } = {
    answer: null,
    since: 0,
    on: null,
  };
  const choose = (w: World, dt: number): void => {
    Object.assign(w, { dt, heavy: 0 });
    movePill(w);
    const on = under(w);
    if (on && on !== state.on) w.noises.play("choix", 0.7);
    state.on = on;
    if (!on || !w.keys.tapped(...PRESS)) return;
    state.answer = on;
    w.noises.play("valide");
  };
  const gift = (w: World, dt: number): void => {
    const { since } = state;
    if (since < DROP.to) return;
    if (since - dt < FILL.from && since >= FILL.from) w.noises.play("charge", 0.8);
    const before = w.hp;
    w.hp = given(since);
    if (before < HP * ROOM && w.hp >= HP * ROOM) w.shake = 6;
    drawLife(w);
  };
  return {
    get accepted() {
      return state.answer === "yes";
    },
    start: () => void Object.assign(state, { answer: null, since: 0, on: null }),
    over: () => state.answer !== null && state.since >= ENDS[state.answer],
    play(w, dt, age, next) {
      const { pill } = w;
      const pull = 1 - Math.exp(-dt * 4);
      w.shake = Math.max(0, w.shake - dt * 8);
      if (age > HELP.burst && age < HELP.whole) {
        pill.x = mix(pill.x, ASK.x + ASK.w / 2, pull);
        pill.y = mix(pill.y, ASK.y + ASK.h / 2, pull);
      }
      if (state.answer) {
        state.since += dt;
        closeBox(w, next, settle((state.since - ENDS[state.answer] + CLOSING) / CLOSING));
        if (state.answer === "yes") gift(w, dt);
      } else if (age >= HELP.end) {
        choose(w, dt);
        drawChoice(w, state.on, age);
      }
      w.keys.frame();
      drawFriend(w, age, state.answer, state.since);
    },
    write(w, hi, age) {
      const { answer, since } = state;
      const shown = (from: number): number => Math.floor(from * SPEED);
      if (answer === "no" && since < ENDS.no - LEAVING)
        bubble(w, hi, { id: "refused", words: t.refused, shown: shown(since) });
      if (!answer && age >= TALKS)
        bubble(w, hi, { id: "help", words: t.help, shown: shown(age - TALKS) });
      if (!answer && age >= HELP.end) writeChoice(hi, state.on);
      if (answer === "yes" && since >= DROP.to) writeLife(w, hi);
    },
  };
}

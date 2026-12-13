import { clamp01, mix, settle } from "../core/ease";
import { SCALE } from "../finale/flat";
import { t } from "../i18n";
import { fail } from "../mercy";
import { ASK } from "./ask";
import { type Box, boxAt, FIRST as ROOM } from "./box";
import { BIG, drawBits, drawHalves, shatter } from "./broken";
import { createHelp, PLENTY } from "./help";
import { FIRST, HELP, type Times, timesOf } from "./lost-times";
import { C, clear, type Paint } from "./paint";
import { at, STRIKES } from "./score";
import type { DuelSong } from "./song";
import { HP, type World } from "./world";

const WORDS = t.pillRefuses;
const LETTERS = 13 * t.pace;
const BREATH = 0.5;
const TEXT_Y = 78;

export type Lost = {
  readonly on: boolean;
  fall(w: World): void;
  update(w: World, dt: number): number | null;
};

export function forget(w: World, bar: number): void {
  const told = w.heard.has("hello1");
  w.heard.clear();
  if (told) w.heard.add("told hello");
  w.locks.clear();
  w.sparks.length = 0;
  w.hits.length = STRIKES.filter((strike) => strike < bar).length;
  Object.assign(w, { hp: HP, hurt: 0, shake: 0 });
}

function say(hi: CanvasRenderingContext2D, age: number, fade: number): void {
  hi.font = `${t.size(11) * SCALE}px "Pixelify Sans", monospace`;
  hi.fillStyle = C.w;
  hi.globalAlpha = fade;
  const left = 192 * SCALE - hi.measureText(WORDS).width / 2;
  hi.fillText(WORDS.slice(0, Math.max(0, Math.floor(age * LETTERS))), left, TEXT_Y * SCALE);
  hi.globalAlpha = 1;
}

function grow(p: Paint, { box, pill }: World, k: number): void {
  if (k <= 0) return;
  const left = mix(pill.x, box.x - 2, k);
  const top = mix(pill.y, box.y - 2, k);
  const right = mix(pill.x, box.x + box.w + 2, k);
  const low = mix(pill.y, box.y + box.h + 2, k);
  p.rect(left, top, right - left, low - top, C.w);
  p.rect(left + 2, top + 2, right - left - 4, low - top - 4, C.k);
}

export function createLost(song: DuelSong): Lost {
  const state = { age: -1, bar: 0, deaths: 0, bits: shatter() };
  const help = createHelp();
  const next: Box = { ...ROOM };
  const scene = (w: World, age: number, times: Times): void => {
    const { p, pill } = w;
    clear(p);
    const back = clamp01((age - times.whole) / (times.end - times.whole));
    grow(p, w, settle(back));
    if (age >= times.burst && age < times.whole) {
      const out = 1 - (1 - clamp01((age - times.burst) / (times.hang - times.burst))) ** 2.4;
      const home = clamp01((age - times.pull) / (times.whole - times.pull)) ** 2.2;
      const waiting = clamp01((age - times.hang) / Math.max(0.01, times.pull - times.hang));
      drawBits(p, state.bits, pill, out * (1 - home), age > times.hang ? 0.9 * waiting : 0);
      return;
    }
    const near = age < times.burst ? settle(age / times.near) : 1 - settle(back);
    const split = age < times.burst && age >= times.crack;
    const gap = split ? 1.2 + 0.8 * clamp01((age - times.crack) / (times.burst - times.crack)) : 0;
    const jump = split ? 2 * Math.exp(-(age - times.crack) * 16) : 0;
    drawHalves(p, { x: pill.x, y: pill.y - jump }, mix(1, BIG, near), gap);
    const ring = back > 0 ? 1 - back : 0;
    if (ring > 0.55) {
      const r = 14 + (1 - ring) * 46;
      for (const way of [0, 1, 2, 3, 4, 5, 6, 7]) {
        const a = (way * Math.PI) / 4;
        p.rect(pill.x + Math.cos(a) * r, pill.y + Math.sin(a) * r, 2, 2, C.w);
      }
    }
  };
  return {
    get on() {
      return state.age >= 0;
    },
    fall(w) {
      Object.assign(state, {
        age: 0,
        bar: w.act.bar,
        deaths: state.deaths + 1,
        bits: shatter(),
      });
      help.start();
      fail("duel");
      song.choke();
    },
    update(w, dt) {
      const times = timesOf(state.deaths);
      const asked = times === HELP;
      const before = state.age;
      state.age += dt;
      const passed = (when: number): boolean => before < when && state.age >= when;
      if (passed(times.crack)) w.noises.play("craque", 1);
      if (passed(times.burst)) w.noises.play("eclate", 1);
      if (passed(times.whole - 0.5)) w.noises.play("recolle", 0.9);
      if (passed(times.whole)) {
        w.noises.play("clac", 0.8);
        boxAt(at(state.bar), next);
        Object.assign(w.box, asked ? ASK : next);
      }
      w.flat.spill(0, 0);
      scene(w, Math.min(state.age, times.end), times);
      if (asked) help.play(w, dt, state.age, next);
      const jolted = (): number => (asked ? (Math.random() - 0.5) * 2 * w.shake : 0);
      const hi = w.flat.blit(jolted(), jolted());
      if (asked) help.write(w, hi, state.age);
      if (times === FIRST && state.age > times.hang && state.age < times.end)
        say(hi, state.age - times.hang - BREATH, 1 - clamp01((state.age - times.whole) / 0.3));
      w.flat.show();
      if (asked ? !help.over() : state.age < times.end) return null;
      state.age = -1;
      forget(w, state.bar);
      if (asked && help.accepted) w.hp = PLENTY;
      song.seek(state.bar);
      return state.bar;
    },
  };
}

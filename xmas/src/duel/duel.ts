import { settle } from "../core/ease";
import { CUES } from "../drag/drag-time";
import type { ScreenLook } from "../ending/screen";
import { createFlat, type Flat, H, W } from "../finale/flat";
import { createKeys } from "../finale/keys";
import { START_ACT } from "../nearly";
import { arrive, CLAC, CLOSED } from "./arrive";
import { beams } from "./beams";
import { lanes, rain, ring } from "./blades";
import { boxAt } from "./box";
import { cures } from "./cures";
import { dark, nightAt } from "./dark";
import { lastStand, wheel } from "./finish";
import { createFoe } from "./foe";
import { heavy } from "./heavy";
import { createLost, forget } from "./lost";
import type { Noises } from "./noise";
import { C, clear, createPaint } from "./paint";
import { drawPanel, writePanel } from "./panel";
import { heavyAt, hurtPill, movePill, showPill } from "./pill";
import { ACTS, actAt, at, WHITE } from "./score";
import { slams } from "./slams";
import { ATTACK, type DuelSong } from "./song";
import { drawSparks } from "./sparks";
import { drawTarget, strikeOf, takeTurn } from "./strike";
import { showDamage, speak } from "./words";
import { createWorld, type World } from "./world";

const OVER = at(WHITE + 1, 8);

export type Duel = {
  readonly flat: Flat;
  readonly ending: number;
  begin(): void;
  finish(): void;
  update(dt: number, look: ScreenLook): void;
};

function attacks(w: World): void {
  slams(w);
  rain(w, at(4), 7);
  lanes(w, at(6), 10);
  ring(w, at(8), 9);
  heavy(w);
  beams(w);
  if (w.act.name === "dark") dark(w);
  rain(w, at(36), 7, 46);
  wheel(w);
  lastStand(w);
}

function drawBox(w: World): void {
  const { p, box, pill, t } = w;
  const { g } = p;
  const strike = strikeOf(w);
  const night = nightAt(t);
  p.rect(box.x - 4, box.y - 4, box.w + 8, box.h + 8, C.k);
  g.save();
  g.beginPath();
  g.rect(box.x, box.y, box.w, box.h);
  g.clip();
  if (strike) drawTarget(w, strike);
  else {
    g.globalAlpha = 1 - night;
    attacks(w);
    if (night > 0.05) {
      g.globalAlpha = 1;
      g.beginPath();
      g.arc(pill.x, pill.y, 21, 0, Math.PI * 2);
      g.clip();
      attacks(w);
    }
  }
  g.restore();
  const ink = night > 0.5 ? C.dim : C.w;
  p.rect(box.x - 2, box.y - 2, box.w + 4, 2, ink);
  p.rect(box.x - 2, box.y + box.h, box.w + 4, 2, ink);
  p.rect(box.x - 2, box.y, 2, box.h, ink);
  p.rect(box.x + box.w, box.y, 2, box.h, ink);
  for (const draw of w.over) draw();
}

function drawWords(w: World): void {
  const jolted = (): number => (Math.random() - 0.5) * 2 * w.shake;
  const hi = w.flat.blit(jolted(), jolted());
  hi.globalAlpha = 1 - settle((w.t - at(WHITE, 5)) / 0.7);
  writePanel(w, hi);
  showDamage(w, hi);
  speak(w, hi);
  hi.globalAlpha = 1;
  w.flat.show();
}

export function createDuel(song: DuelSong, noises: Noises): Duel {
  const flat = createFlat();
  const w = createWorld(flat, createPaint(flat.g), createKeys(), noises);
  const foe = createFoe();
  const lost = createLost(song);
  const state = { time: 0 };
  const leap = (bar: number): void => {
    forget(w, bar);
    song.seek(bar);
    state.time = ATTACK + at(bar);
  };
  Object.assign(window, { __duel: { w, time: () => state.time, leap } });
  const frame = (look: ScreenLook): void => {
    const { p, pill, box, t, dt } = w;
    w.act = actAt(t);
    w.heavy = heavyAt(t);
    w.shake = Math.max(0, w.shake - dt * 18);
    for (const list of [w.threats, w.over]) list.length = 0;
    boxAt(t, box);
    takeTurn(w);
    if (strikeOf(w)) Object.assign(pill, { x: box.x + box.w / 2, y: box.y + box.h / 2, vy: 0 });
    else {
      movePill(w);
      cures(w);
    }
    w.trays.length = 0;
    w.keys.frame();
    clear(p);
    foe.draw(w);
    drawBox(w);
    if (!strikeOf(w)) showPill(w);
    if (t < at(WHITE)) hurtPill(w);
    drawSparks(w);
    drawPanel(w);
    const white = settle((t - at(WHITE)) / (OVER - at(WHITE))) ** 1.4;
    p.g.globalAlpha = white;
    if (white > 0) p.rect(0, 0, W, H, C.w);
    p.g.globalAlpha = 1;
    if (white > 0) look.glare = Math.max(look.glare, 3 * white);
    drawWords(w);
  };
  return {
    flat,
    get ending() {
      return (w.t - at(WHITE)) / (OVER - at(WHITE));
    },
    finish: () => leap(40),
    begin() {
      forget(w, 0);
      foe.calm();
      w.keys.frame();
      if (song.time < 0) song.drop(CUES.over);
      state.time = song.time;
      const act = ACTS[START_ACT - 1];
      if (act && START_ACT > 1) leap(act.bar);
    },
    update(dt, look) {
      if (lost.on) {
        const bar = lost.update(w, dt);
        if (bar !== null) state.time = ATTACK + at(bar);
        return;
      }
      w.dt = song.pace(state.time, dt);
      state.time += w.dt;
      w.t = state.time - ATTACK;
      if (state.time < CLAC) {
        if (state.time >= CLOSED) movePill(w);
        w.keys.frame();
        arrive(w, state.time);
        return;
      }
      frame(look);
      if (w.hp <= 0) lost.fall(w);
    },
  };
}

import * as THREE from "three";
import type { Dream } from "./dream";
import { ramp, toward } from "./glsl";
import { DARK, FILM, GONE, LOGO, OFF, ON, OUT, PRESS, REELS, SPAN, TEXT, TURNS } from "./tv-time";
import { GLASS } from "./white-size";

const SNOW = 0.28;
const DOT = 0.012;
const ROOM = 1.5;

const tone = new THREE.Color();
const gaze = new THREE.Vector3();
const way = new THREE.Vector3();

const since = (from: number, long: number, t: number): number => ramp(from, from + long, t);
const passed = (was: number, now: number, at: number): boolean => was < at && now >= at;

function openTube(open: THREE.Vector2, t: number): void {
  const shut = t - OFF;
  if (t < ON) open.set(0, 0);
  else if (shut < 0)
    open.set(
      DOT + (1.1 - DOT) * since(ON + 0.1, 0.32, t),
      DOT + (1.1 - DOT) * since(ON + 0.4, 0.45, t),
    );
  else if (shut > 0.62) open.set(0, 0);
  else
    open.set(
      1.1 - (1.1 - DOT) * since(OFF + 0.26, 0.34, t),
      1.1 - (1.1 - DOT) * since(OFF, 0.24, t),
    );
}

function spotAt(t: number): number {
  const born = since(ON, 0.1, t) * (1 - since(ON + 0.3, 0.3, t));
  const last = since(OFF + 0.45, 0.15, t) * (1 - ramp(OFF + 0.75, GONE, t));
  return Math.max(born, last);
}

function snowAt(t: number): number {
  const into = (t - FILM) / SPAN;
  const cut = Math.round(into);
  if (t < FILM) return since(ON + 0.3, 0.2, t);
  if (cut > REELS)
    return 1 - ramp(0, SNOW, Math.min(...TURNS.map((turn) => Math.abs(t - LOGO - TEXT - turn))));
  return 1 - ramp(0, SNOW, Math.abs(t - FILM - cut * SPAN));
}

function hear({ audio }: Dream, was: number, t: number): void {
  if (passed(was, t, PRESS)) audio.knock(0.16);
  if (passed(was, t, ON)) audio.wakeTube();
  for (const i of Array.from({ length: REELS + 1 }, (_, n) => n))
    if (passed(was, t, FILM + i * SPAN - SNOW * 0.6)) audio.turnKnob();
  if (TURNS.some((turn) => passed(was, t, LOGO + TEXT + turn - SNOW * 0.6))) audio.turnKnob();
  if (passed(was, t, OFF)) audio.killTube();
  audio.tubeHum(t > ON && t < OFF ? 0.35 + 0.65 * snowAt(t) : 0);
}

function write({ white, audio }: Dream, t: number, dt: number): void {
  const { logo, words } = white.tv.screen;
  const drawn = t > LOGO + 0.5 && t < OFF ? logo.draw(t - LOGO - 0.5) : null;
  const wrote = t > LOGO + TEXT ? words.write(t - LOGO - TEXT) : null;
  if (drawn) audio.wax.rub(drawn[0] / 256, -drawn[1] / 256, dt);
  else if (wrote) audio.wax.rub(wrote[0], -wrote[1] * 0.5, dt);
  else if (t < OFF) audio.wax.lift();
}

export function leanIn({ camera, white, live }: Dream, dt: number): void {
  const { tv, state } = white;
  gaze.set(-GLASS.x, GLASS.y, tv.front()).sub(camera.position);
  const far = gaze.length();
  const facing = gaze.normalize().dot(way.set(0, 0, -1).applyQuaternion(camera.quaternion));
  const drawn = ramp(0.8, 0.96, facing) * since(ON, 4, live.done) * (1 - since(GONE, 3, live.done));
  const wide = (Math.atan((GLASS.h * 0.92) / far) * 360) / Math.PI;
  state.lean = toward(state.lean, drawn * Math.max(0, Math.min(24, 72 - wide)), ROOM, dt);
}

export function runTv(d: Dream, was: number, dt: number): void {
  const { live, white } = d;
  const { tv, state, iu, u } = white;
  const t = live.done;
  const { screen } = tv;
  const pressed = since(PRESS - 0.15, 0.15, t) * (1 - since(PRESS + 0.05, 0.35, t));
  state.emerge = ramp(OUT[0], OUT[1], t);
  state.press = pressed;
  state.gold = ramp(ON + 0.4, ON + 9, t) * (1 - ramp(GONE + 1.5, DARK, t));
  iu.uPlay.value = since(0, 1.1, t);
  iu.uGoneP.value = since(ON, 0.35, t);
  openTube(screen.u.uOpen.value, t);
  screen.u.uSpot.value = spotAt(t);
  screen.u.uSnow.value = snowAt(t);
  screen.u.uPage.value = t > LOGO ? 1 : 0;
  screen.u.uLift.value = ramp(LOGO + TEXT - 1.5, LOGO + TEXT, t);
  const reel = Math.floor((t - FILM) / SPAN);
  const filmed = t > FILM && reel < REELS;
  d.tube.state.front = Math.max(d.tube.state.front, 112);
  if (filmed) {
    const shot = white.film.shoot(d, reel, (t - FILM) / SPAN - reel, dt);
    if (shot) screen.u.uFilm.value = shot;
  }
  tone.set(filmed ? white.film.glowOf(reel) : "#ffc48a");
  u.uTone.value.lerp(tone, 1 - Math.exp(-5 * dt));
  const lit = since(ON + 0.2, 0.6, t) * (1 - since(OFF + 0.05, 0.5, t));
  const flicker = 1 - 0.1 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 3.1)) - 0.25 * snowAt(t);
  u.uScreen.value.set(-GLASS.x, GLASS.y, tv.front() - 0.1, lit * flicker);
  const films = Math.floor((t - FILM + SNOW * 0.6) / SPAN) + 1;
  const last = TURNS.filter((turn) => t > LOGO + TEXT + turn - SNOW * 0.6).length;
  const turns = Math.max(0, Math.min(REELS + 1, films)) + last;
  const [knob] = tv.knobs;
  if (knob) knob.rotation.z = toward(knob.rotation.z, -turns * 0.72, 16, dt);
  state.night = ramp(LOGO + TEXT, OFF - 1, t);
  hear(d, was, t);
  write(d, t, dt);
}

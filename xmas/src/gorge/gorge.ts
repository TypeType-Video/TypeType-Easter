import * as THREE from "three";
import { mix, settle } from "../core/ease";
import { prepare } from "../core/prepare";
import { breathe } from "../core/slices";
import { fail } from "../mercy";
import type { MusicClock } from "../music/clock";
import { createGorgeAudio } from "./audio";
import { createBody } from "./body";
import { createBurst } from "./burst";
import { freeCuts } from "./cuts";
import { createDrops } from "./drops";
import { createFlight } from "./flight";
import { createGaze } from "./gaze";
import { createLens } from "./lens";
import { createLifeBar } from "./life-bar";
import { createLights } from "./lights";
import { momentAt } from "./moment";
import { createHands, type Steer } from "./player";
import { things } from "./score";
import { createThroat } from "./throat";
import { at, BANG, BAR, partOf } from "./time";
import { createTrial } from "./trial";
import { createView } from "./view";

const BACK = 1.5;
const BREATH = 0.9;
const WAKING = 1.3;
const SAFE = at(66.5);
const HINT = { from: 0.5, to: at(3.6) };
const WELL = 2.6;
const SOON = 2;
const SMALL = new THREE.Vector2(64, 36);
const REHEARSED = [
  3, 7.95, 9.1, 10.2, 11.4, 13.3, 37, 45, 47.3, 53.4, 60.45, 61.4, 65.5, 66.6, 67.2, 67.42, 67.5,
  67.62, 67.9, 68.5,
] as const;
export const RACE_AT = BANG + BAR * SOON;

export type Gorge = Awaited<ReturnType<typeof createGorge>>;

export async function createGorge(
  renderer: THREE.WebGLRenderer,
  ctx: AudioContext,
  out: AudioNode,
  clock: MusicClock,
) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0);
  const throat = await createThroat(renderer);
  await breathe();
  const lights = createLights(throat);
  const flight = createFlight(lights);
  const body = createBody(throat.u.uGrip.value);
  const burst = createBurst();
  const drops = createDrops();
  const lens = createLens(renderer);
  const view = createView(throat, lens);
  const gaze = createGaze();
  const bar = createLifeBar();
  const audio = createGorgeAudio(ctx, out, clock);
  const trial = createTrial();
  const { me } = trial;
  const hands: { steer: () => Steer } = { steer: createHands() };
  const state = { back: 0, from: 0, to: 0, woke: WAKING, falls: 0 };
  scene.add(throat.mesh, flight.group, body.group, burst.mesh, drops.mesh);

  const draw = (t: number, dt: number): void => {
    const m = momentAt(Math.max(1e-4, t));
    gaze.draw(m, me, dt);
    lights.draw(m, me);
    flight.draw(m, me);
    lights.end();
    burst.draw(m);
    drops.draw(m);
    view.draw(m, me, dt);
    body.draw(m, gaze.looks, view.camera.position);
    state.woke += dt;
    lens.look.uFrom.value = 1 - settle(state.woke / WAKING);
    if (state.woke >= WAKING) lens.forget();
    lens.render(scene, view.camera);
  };
  const rewind = (to: number): void => {
    state.from = trial.t;
    state.to = to;
    state.back = BACK;
    state.falls += 1;
    audio.sink(BACK * 0.8);
  };
  const runBack = (dt: number): void => {
    state.back = Math.max(0, state.back - dt);
    const k = settle(1 - state.back / BACK);
    bar.draw(k, dt);
    draw(mix(state.from, state.to, k), dt);
    if (state.back > 0) return;
    trial.reset(state.to);
    audio.play(state.to);
  };
  const follow = (t: number, dt: number): void => {
    const heard = trial.advance(t, hands.steer);
    if (heard.hit) {
      view.jolt();
      audio.thud();
    }
    for (const passing of heard.passing) audio.whiz(passing);
    draw(t, dt);
    bar.draw(t > SAFE ? 1 : me.life, dt);
    bar.hint(t > HINT.from && t < HINT.to);
    if (t > BANG) bar.show(false);
    if (me.life > 0 || t >= SAFE) return;
    fail("fall");
    const part = partOf(t);
    rewind(part === 0 ? 0 : at(part) - BREATH);
  };
  const still = (t: number): void => {
    trial.reset(Math.max(0, t - 2.4));
    trial.advance(t, hands.steer);
    draw(t, 0.4);
  };
  return {
    scene,
    still,
    audio,
    trial,
    hands,
    state,
    things,
    async rehearse(): Promise<void> {
      lens.fit(SMALL);
      await prepare(renderer, scene, [{ camera: view.camera, target: lens.target }]);
      await lens.prepare();
      for (const bar of REHEARSED) {
        await breathe();
        still(at(bar));
      }
      await breathe();
      lens.fit();
      still(at(REHEARSED[0]));
      trial.reset(0);
    },
    enter(): void {
      lens.remember();
      state.woke = 0;
      trial.reset(0);
      bar.show(true);
    },
    jump(t: number): void {
      trial.reset(t);
      bar.show(true);
      audio.play(t);
    },
    again(): void {
      if (state.back === 0 && trial.t < BANG) rewind(0);
    },
    frame(dt: number): boolean {
      if (state.back > 0) {
        runBack(dt);
        return false;
      }
      const t = audio.now();
      if (t <= trial.t) draw(trial.t, dt);
      else follow(t, dt);
      return t > BANG + WELL;
    },
    free(): void {
      bar.remove();
      lens.dispose();
      freeCuts();
      audio.free();
    },
  };
}

import type * as THREE from "three";
import { setAudio } from "../core/audio-state";
import { settle } from "../core/ease";
import type { ScreenLook } from "../ending/screen";
import type { MusicClock } from "../music/clock";
import type { M1 } from "../music/m1";
import { REPRISES } from "../music/m1-reprises";
import { hush } from "../pause";
import { keepTrial } from "../resume";
import { whiteNotes } from "../traces/white-notes";
import { createFightSound } from "./fight-sound";
import { stageTrials } from "./finale-cast";
import {
  CARRY,
  FADE,
  type FinaleLive,
  floorOf,
  held,
  LAST,
  OUT,
  PLAYED,
  RELEASE_AFTER,
  type Stage,
  type Trial,
  type View,
  WELL_GLARE,
  WHITE_IN,
  whiteOut,
  whiteView,
} from "./finale-live";
import { createMotion } from "./finale-motion";
import { createReleaser } from "./finale-release";
import { trialRuns } from "./finale-runs";
import { createHud } from "./hud";
import { createRaceSong } from "./race-song";
import { createSfx } from "./sfx";
import { createTrialMix } from "./trial-mix";

const MOVING = 4;
const QUIET = 3;
export type Finale = {
  readonly over: boolean;
  rehearse(): Promise<void>;
  begin(from?: Stage): void;
  update(dt: number, look: ScreenLook): View;
  readonly views: readonly View[];
  near(): readonly View[];
  rawShot(): Promise<View>;
};

type Stagehands = {
  readonly renderer: THREE.WebGLRenderer;
  readonly ctx: AudioContext;
  readonly music: M1;
  readonly clock: MusicClock;
  readonly out: AudioNode;
  readonly environment: Promise<THREE.Texture>;
  early(view: View): void;
};

export async function createFinale(
  { renderer, ctx, music, clock, out, environment, early }: Stagehands,
  jump: (step: number) => void,
): Promise<Finale> {
  const hud = createHud();
  const mix = createTrialMix(ctx, out);
  const sfx = await createSfx(ctx, mix);
  const song = createRaceSong(ctx, mix.music);
  const sound = createFightSound(ctx, mix, sfx);
  const trials = await stageTrials(renderer, sound, song, await environment, early);
  const { race, fight, duel } = trials;
  const home = whiteView();
  const views = [race, fight, duel.flat, home];
  const live: FinaleLive = {
    stage: "race",
    left: -1,
    time: 0,
    since: 0,
    carryRed: 0,
    carryGlare: 0,
    shown: race,
    whiteIn: 0,
    over: false,
  };
  const motion = createMotion();
  const releaser = createReleaser([race, fight], [duel.flat.scene, home.scene]);
  const bar = (): number => (music.route?.where(clock.heard()) ?? 0) / 16;
  const api = { stage: live.stage, bar: 0, moving: false, eye: motion.eye, aim: motion.aim };
  Object.assign(window, { __finale: api });
  const floor = (trial: Trial): number | null => floorOf(live, trial, bar());
  const enter = (next: Stage): void => {
    live.stage = next;
    keepTrial(next);
    Object.assign(live, { left: -1, since: 0, carryRed: 0, carryGlare: 0 });
    music.fade(0, 0.1);
    if (next === "race") race.begin(REPRISES.race);
    else song.land();
    if (next === "fight") fight.begin();
    if (next === "duel") duel.begin();
    if (next === "home") {
      hud.show(false);
      const notes = whiteNotes(QUIET);
      hush(ctx, notes);
      setAudio(notes, "resume");
      music.stop(FADE);
    }
  };
  const handoff = ({ red, glare }: ScreenLook, next: Stage): void => {
    enter(next);
    Object.assign(live, { carryRed: red, carryGlare: glare });
  };
  const win = (trial: Trial, next: Trial | null): void => {
    if (live.left >= 0) return;
    live.left = live.time;
    music.route?.leave(REPRISES[trial] + OUT, next ? held(next) : undefined);
  };
  const runs = trialRuns(trials, hud, floor, music, clock, sound.song);
  Object.assign(api, {
    finish: () =>
      live.stage === "duel"
        ? duel.finish()
        : live.stage !== "home" && win(live.stage, runs[live.stage].next),
  });
  return {
    get over() {
      return live.over;
    },
    rehearse: async () =>
      void (await Promise.all([
        song.open(),
        sound.song.open(),
        sound.duel.open(),
        sound.noises.open(),
      ])),
    views,
    near: () => views.slice(PLAYED[live.stage], PLAYED[live.stage] + 2),
    async rawShot() {
      await fight.rehearse();
      return fight.present(fight);
    },
    begin(from = "race") {
      hud.show(true);
      if (from !== "race") jump(REPRISES[from === "home" ? LAST : from] * 16);
      music.route?.hold(...held(from === "home" ? LAST : from));
      enter(from);
      if (from === "race") live.carryGlare = WELL_GLARE;
    },
    update(dt, look) {
      const from = live.stage;
      const view = step(dt, look);
      const cut = live.stage !== from;
      const shown = motion.view(view);
      api.moving = live.left >= 0 || live.since < MOVING;
      return (cut ? from : live.stage) === "fight" ? fight.present(shown) : shown;
    },
  };
  function step(dt: number, look: ScreenLook): View {
    live.time += dt;
    live.since += dt;
    const b = bar();
    api.stage = live.stage;
    api.bar = b;
    if (live.since > RELEASE_AFTER) releaser.upTo(PLAYED[live.stage]);
    const carried = 1 - settle(live.since / CARRY);
    look.red = Math.max(look.red, live.carryRed * carried);
    look.glare = Math.max(look.glare, live.carryGlare * carried);
    if (live.stage !== "duel" && live.stage !== "home") {
      const trial = live.stage;
      const run = runs[trial];
      if (run.play(dt, look, b) !== "on") win(trial, run.next);
      if (trial === "fight" ? fight.over : live.left >= 0 && b >= REPRISES[run.next])
        handoff(look, run.next);
      return run.view;
    }
    if (live.stage === "duel") {
      duel.update(dt, look);
      if (duel.ending >= 1) {
        const glare = look.glare;
        enter("home");
        live.carryGlare = glare;
        live.whiteIn = WHITE_IN;
      } else {
        live.shown = duel.flat;
        return duel.flat;
      }
    }
    return whiteOut(live, look, home);
  }
}

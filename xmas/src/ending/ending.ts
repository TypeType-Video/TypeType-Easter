import type * as THREE from "three";
import { fitAspect } from "../core/aspect";
import { setAudio } from "../core/audio-state";
import type { Stage as FinaleStage } from "../finale/finale-live";
import { RACE_AT } from "../gorge/gorge";
import { at, BANG } from "../gorge/time";
import { countLoop } from "../loop";
import { REPRISES } from "../music/m1-reprises";
import { hush, wakeOnTouch } from "../pause";
import { WALK } from "../walk";
import { ASLEEP } from "./bloc";
import { loadEndingParts } from "./ending-parts";
import { calmLook } from "./screen";

type Stage = "idle" | "bloc" | "fall" | "finale";
const LEAD = 0.15;
const COUNT_IN = 1;
const FIN = 60;
const WHITE = BANG + 2.35;
const CALM = calmLook();
const FINALES: readonly FinaleStage[] = ["race", "fight", "duel", "home"];

export type Ending = {
  readonly running: boolean;
  readonly over: boolean;
  scenes(): readonly THREE.Object3D[];
  near(): readonly THREE.Object3D[];
  begin(): void;
  retry(): void;
  frame(dt: number): void;
};

export async function createEnding(
  renderer: THREE.WebGLRenderer,
  built: (part: number) => void,
): Promise<Ending> {
  const { ctx, dialog, bloc, gorge, music, clock, finale, screen } = await loadEndingParts(
    renderer,
    built,
    LEAD,
  );
  const live: { stage: Stage; scored: boolean } = { stage: "idle", scored: false };
  const api = { stage: live.stage, gorge };
  Object.assign(window, { __ending: api });
  addEventListener("mousemove", (event) => {
    if (live.stage === "bloc" && document.pointerLockElement !== null)
      bloc.look(event.movementX * WALK.mouseSensitivity, event.movementY * WALK.mouseSensitivity);
  });
  const wake = (): void => {
    hush(ctx);
    setAudio(ctx, "resume");
    renderer.toneMappingExposure = 1;
  };
  const score = (time: number): void => {
    live.scored = true;
    music.start(REPRISES.race * 16, time);
    clock.set(REPRISES.race * 16, time);
  };
  const race = (from: FinaleStage): void => {
    live.stage = "finale";
    finale.begin(from);
    gorge.free();
  };
  const underMask = (dt: number): void => {
    const masked = bloc.update(dt, screen.look);
    if (masked) gorge.audio.prelude(ASLEEP);
    fitAspect(bloc.camera);
    screen.render(bloc.scene, bloc.camera, performance.now() / 1000);
    if (gorge.audio.now() < 0) return;
    live.stage = "fall";
    gorge.enter();
  };
  const falling = (dt: number): void => {
    const through = gorge.frame(dt);
    if (gorge.trial.t > WHITE && !live.scored) score(gorge.audio.timeOf(RACE_AT));
    if (!through) return;
    countLoop();
    race("race");
  };
  const ending: Ending = {
    get running() {
      return live.stage !== "idle";
    },
    get over() {
      return finale.over;
    },
    scenes() {
      const views = finale.views.map((view) => view.scene);
      if (live.stage === "finale") return views;
      return live.stage === "fall" ? [gorge.scene, ...views] : [bloc.scene, gorge.scene, ...views];
    },
    near() {
      if (live.stage === "finale") return finale.near().map((view) => view.scene);
      const first = finale.views[0];
      if (live.stage === "fall" && first) return [gorge.scene, first.scene];
      return [bloc.scene, gorge.scene];
    },
    begin() {
      if (live.stage !== "idle") return;
      wake();
      void gorge.audio.open();
      void finale.rehearse();
      live.stage = "bloc";
      bloc.start();
    },
    retry() {
      if (live.stage === "fall") gorge.again();
      if (live.stage !== "bloc") return;
      gorge.audio.cancel();
      bloc.start();
    },
    frame(dt) {
      api.stage = live.stage;
      const look = Object.assign(screen.look, CALM);
      if (live.stage === "bloc") underMask(dt);
      else if (live.stage === "fall") falling(dt);
      else if (live.stage === "finale") {
        const shot = finale.update(dt, look);
        screen.render(shot.scene, shot.camera, clock.seconds(), shot.raw === true);
      }
    },
  };
  const query = new URLSearchParams(location.search);
  const jumpTo = async (bar: number): Promise<void> => {
    wake();
    dialog.hide();
    await Promise.all([gorge.audio.open(), finale.rehearse()]);
    live.stage = "fall";
    gorge.jump(at(bar));
    wakeOnTouch(ctx);
  };
  const stage = FINALES.find((name) => name === query.get("finale"));
  if (query.has("chute")) await jumpTo(Number(query.get("chute")) || 0);
  else if (query.has("fin")) await jumpTo(FIN);
  else if (query.has("finale")) {
    wake();
    dialog.hide();
    await finale.rehearse();
    score(ctx.currentTime + COUNT_IN);
    race(stage ?? "race");
    wakeOnTouch(ctx);
  } else if (query.has("ending")) ending.begin();
  return ending;
}

import type * as THREE from "three";
import { setAudio } from "../core/audio-state";
import { startPhysics } from "../core/physics";
import { later } from "../core/rush";
import { breathe } from "../core/slices";
import { fetchSound } from "../core/sound-file";
import { createFinale, type Finale } from "../finale/finale";
import { roomLight } from "../finale/finale-cast";
import { createGorge, type Gorge } from "../gorge/gorge";
import { createMusicClock, type MusicClock } from "../music/clock";
import { createM1, type M1 } from "../music/m1";
import { speaker } from "../pause";
import { type Bloc, createBloc } from "./bloc";
import { createDialog, type Dialog } from "./dialog";
import { createScreen, type Screen } from "./screen";
import { createViews } from "./views";

export type EndingParts = {
  readonly ctx: AudioContext;
  readonly dialog: Dialog;
  readonly bloc: Bloc;
  readonly gorge: Gorge;
  readonly music: M1;
  readonly clock: MusicClock;
  readonly finale: Finale;
  readonly screen: Screen;
};

export async function loadEndingParts(
  renderer: THREE.WebGLRenderer,
  built: (part: number) => void,
  lead: number,
): Promise<EndingParts> {
  const ctx = new AudioContext();
  setAudio(ctx, "suspend");
  const out = new GainNode(ctx, { gain: 1 });
  out.connect(speaker(ctx));
  const environment = roomLight(renderer);
  const dialog = createDialog(ctx, out);
  const [bloc, didge] = await Promise.all([
    createBloc(dialog),
    fetchSound("music/didge")
      .then((data) => ctx.decodeAudioData(data))
      .catch((error: unknown) => {
        console.warn("The fall music plays without the didgeridoo:", error);
        return undefined;
      }),
    startPhysics(),
  ]);
  const views = createViews(renderer);
  views.early(bloc);
  const music = createM1(ctx, out, didge);
  const clock = createMusicClock(ctx);
  built(0.2);
  const gorge = await createGorge(renderer, ctx, out, clock);
  await later(() => gorge.rehearse());
  built(0.2);
  const finale = await createFinale(
    { renderer, ctx, music, clock, out, environment, early: views.early },
    (step) => {
      const at = ctx.currentTime + lead;
      music.start(step, at);
      clock.set(step, at);
    },
  );
  const screen = createScreen(renderer);
  built(0.3);
  await later(async () => {
    await views.done([bloc, ...finale.views]);
    built(0.3);
    await screen.prepare();
    const raw = await finale.rawShot();
    await breathe();
    screen.render(raw.scene, raw.camera, 0, true);
    screen.render(raw.scene, raw.camera, 0, false);
  });
  return { ctx, dialog, bloc, gorge, music, clock, finale, screen };
}

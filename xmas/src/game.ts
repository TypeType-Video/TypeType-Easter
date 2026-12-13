import { awaken } from "./awaken";
import { HATCH_Z } from "./burrow";
import { due } from "./core/cadence";
import { lockPointer } from "./core/pointer-lock";
import { seeded } from "./core/random";
import { indices } from "./core/range";
import { PACE, pace } from "./core/slices";
import { wakeAudio } from "./earth-audio";
import { BOOST } from "./earth-keys";
import { buryAt } from "./earth-land";
import { moveOnEarth } from "./earth-move";
import { createEarthRun, freshLive, type Game } from "./earth-run";
import { viewOnEarth } from "./earth-view";
import { DOOR_Z } from "./flesh-earth";
import { atmosphere } from "./hall";
import { t } from "./i18n";
import { startOf, travel } from "./journey";
import { element, followWindow } from "./page";
import { createPath } from "./path";
import { createPause } from "./pause";
import { createPortal } from "./portal";
import { resumeTrial } from "./resume";
import { createRoom } from "./room";
import { createStage } from "./stage";
import { startFromQuery } from "./start-query";
import { createWorldMemory } from "./world-memory";

const canvas = element("scene", HTMLCanvasElement);
const loading = element("loading", HTMLElement);
const bar = element("bar", HTMLElement);
const enter = element("enter", HTMLElement);
bar.setAttribute("aria-label", t.loading);

const { renderer, resolution, scene, camera } = createStage(canvas);

atmosphere(scene);
const room = createRoom(scene, renderer);
resumeTrial();
const query = new URLSearchParams(location.search);
const seed = Number(query.get("seed") ?? Math.floor(Math.random() * 2 ** 32));
const random = seeded(seed);
const path = createPath(random);
const portal = createPortal(room, path);
const live = freshLive();
const game: Game = { stage: "earth", through: 0, door: 0, z: 0 };
Object.assign(window, { __game: game, __renderer: renderer });

const pause = createPause(() => ({
  retry: live.ending?.running ? () => live.ending?.retry() : null,
  zone: (q) => {
    q.set("seed", String(seed));
    if (live.ending?.over) q.set("retour", "");
    else if (game.stage === "body" && live.body) q.set("body", live.body.state.zone);
    else if (live.buried) q.set("buried", "");
  },
}));

const run = createEarthRun({ renderer, scene, camera }, { portal, path, live, game });
const memory = createWorldMemory(renderer, run);
const { walker, look, keys } = run;
function wake(): void {
  wakeAudio(live);
}

addEventListener("pointerdown", () => {
  if (!live.ready) return;
  if (live.audio && document.pointerLockElement !== null) keys.pressed = true;
  wake();
  enter.classList.add("gone");
  pause.start();
  lockPointer();
});

function tempo(): void {
  const still = !enter.classList.contains("gone") || live.body?.state.done === true;
  const asked = portal.waiting || live.site?.door.waiting === true;
  if (live.ready) pace(still || asked ? PACE.waiting : PACE.playing, pause.on);
}

function frame(now: number): void {
  if (live.ending?.over) {
    awaken(renderer, pause).catch((error: unknown) =>
      console.error("The white room could not open:", error),
    );
    return;
  }
  requestAnimationFrame(frame);
  if (!due(now)) return;
  const elapsed = live.last === null ? 0.016 : (now - live.last) / 1000;
  const dt = Math.min(0.05, elapsed);
  live.last = now;
  tempo();
  if (pause.on) return;
  if (!live.ready) return;
  resolution.frame(elapsed);
  memory.step();
  if (live.body?.state.done && live.ending) live.ending.begin();
  if (live.ending?.running) {
    memory.enterEnding();
    live.ending.frame(dt);
    return;
  }
  if (game.stage === "body" && live.body) {
    memory.enterBody();
    for (const _ of indices(1, keys.boosted ? BOOST : 1)) live.body.frame(dt, false);
    live.body.frame(dt);
    return;
  }
  const stride = moveOnEarth(run, dt);
  viewOnEarth(run, stride, dt, elapsed, now);
}

const shown = { built: 0 };

function open(): void {
  if (live.site && (query.has("buried") || query.has("door")))
    buryAt(run, live.site, query.has("door") ? DOOR_Z + 2.5 : query.has("x") ? walker.z : HATCH_Z);
  live.ready = true;
  loading.classList.add("done");
}

travel({
  run,
  room,
  path,
  random,
  seed,
  start: startOf(query),
  open,
  built(part) {
    shown.built += part;
    bar.style.setProperty("--loaded", String(Math.min(1, shown.built)));
  },
}).catch((error: unknown) => {
  console.error("Noel could not finish loading:", error);
  bar.classList.add("failed");
});

followWindow(camera, renderer);
startFromQuery(query, walker, look, enter);

requestAnimationFrame(frame);

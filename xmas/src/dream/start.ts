import * as THREE from "three";
import { setAudio } from "../core/audio-state";
import { due } from "../core/cadence";
import { lockPointer } from "../core/pointer-lock";
import { PACE, pace } from "../core/slices";
import { element, followWindow } from "../page";
import { createPause, hushFor, type Pause } from "../pause";
import { whiteNotes } from "../traces/white-notes";
import { type Drawing, drawRoom } from "../wake/drawing";
import { createDream } from "./dream";
import { jumpTo } from "./jump";
import { createStep } from "./step";
import { warmDream } from "./warm";

const LIFT = 0.7;
const SLOWEST = 0.05;

type Kept = {
  readonly veil: Drawing;
  readonly rest: Promise<unknown>;
  readonly pause: Pause;
};

function createRenderer(): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    canvas: element("scene", HTMLCanvasElement),
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.debug.checkShaderErrors = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

function keepWaking(ac: AudioContext, pause: Pause): void {
  const wake = (): void => {
    pause.start();
    if (pause.on) return;
    setAudio(ac, "resume");
    lockPointer();
  };
  addEventListener("pointerdown", wake);
  addEventListener("keydown", (event) => {
    if (event.code !== "Escape") wake();
  });
  wake();
}

async function open(renderer: THREE.WebGLRenderer, kept: Kept): Promise<void> {
  const { veil, rest, pause } = kept;
  const query = new URLSearchParams(location.search);
  pace(PACE.waiting);
  const dream = await createDream(renderer);
  veil.share(0.45);
  const step = createStep(dream);
  const api = { ...dream, frame: step, auto: !query.has("manuel") };
  const clock = { last: 0 };
  followWindow(dream.camera, renderer);
  jumpTo(dream, query.get("scene") ?? "1");
  await warmDream(dream, veil.share);
  await rest;
  await veil.finish();
  if (!query.has("scene")) Object.assign(dream.player, { yaw: 0, pitch: 0 });
  Object.assign(window, { __fin: api });
  hushFor(dream.audio.ac);
  keepWaking(dream.audio.ac, pause);
  renderer.setAnimationLoop((now) => {
    if (!due(now)) return;
    const elapsed = (now - clock.last) / 1000 || 0.016;
    clock.last = now;
    if (!api.auto || pause.on) return;
    step(Math.min(SLOWEST, elapsed));
  });
  element("loading", HTMLElement).classList.add("done");
  document.body.dataset.ready = "1";
  veil.lift(LIFT);
}

export function openDream(kept: Kept): Promise<void> {
  return open(createRenderer(), kept);
}

export function reopenDream(): Promise<void> {
  element("enter", HTMLElement).classList.add("gone");
  const veil = drawRoom();
  setAudio(whiteNotes(0), "resume");
  return open(createRenderer(), {
    veil,
    rest: Promise.resolve(),
    pause: createPause(() => ({ retry: null, zone: (q) => q.set("retour", "") })),
  });
}

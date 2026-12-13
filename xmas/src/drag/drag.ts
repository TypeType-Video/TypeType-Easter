import * as THREE from "three";
import { mix, settle } from "../core/ease";
import type { Person } from "../ending/staff";
import type { PixelLens, Shot } from "../finale/pixel-lens";
import { createArms } from "./drag-arms";
import { createDragged } from "./drag-body";
import { createChunks } from "./drag-chunks";
import { createDragEye } from "./drag-eye";
import { createHeart } from "./drag-heart";
import { createDragLens, LAYERS } from "./drag-lens";
import { createDragLights } from "./drag-lights";
import { createPuffs } from "./drag-puffs";
import { createStoreys } from "./drag-storeys";
import { CUES, STOREY, slabsBelow } from "./drag-time";
import { createWitnesses } from "./drag-witness";
import { createDragWords } from "./drag-words";
import { lightEveryLayer, onLayer } from "./every-layer";

const SHIVER = 0.19;
const FRESH = { t: -1, opened: 0, bursts: 0, shivers: 0, held: false, under: false };

type DragEvents = {
  burst(x: number): void;
  grab(x: number): void;
  open(k: number, x: number): void;
  under(): void;
};

export type Drag = {
  readonly group: THREE.Group;
  readonly time: number;
  readonly on: boolean;
  readonly over: boolean;
  rehearse(): Promise<void>;
  start(): void;
  update(dt: number): void;
  present(): Shot;
  reset(): void;
  dispose(): void;
};

type Stage = {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly lens: PixelLens;
  readonly person: Person;
  readonly holder: THREE.Object3D;
  readonly witnesses: readonly Person[];
  readonly events: DragEvents;
};

export function createDrag(stage: Stage): Drag {
  const { renderer, scene, camera, lens, person, holder, events } = stage;
  const group = new THREE.Group();
  const storeys = createStoreys();
  const chunks = createChunks();
  const puffs = createPuffs();
  const arms = createArms();
  const lights = createDragLights();
  const crowd = createWitnesses(stage.witnesses);
  const body = createDragged(person, holder);
  const eye = createDragEye(camera);
  const view = createDragLens(renderer, lens);
  const words = createDragWords();
  const below = new THREE.Group();
  below.add(storeys.group, chunks.mesh, puffs.mesh, crowd.group);
  group.add(below, arms.group, lights.group);
  group.visible = false;
  const state = { ...FRESH };
  const { look } = view;
  const heart = createHeart(look);
  const cues = (t: number): void => {
    if (t > SHIVER * (state.shivers + 1) && state.bursts < 2) {
      state.shivers += 1;
      chunks.spit(state.shivers % 2 ? 0.82 : -0.82, 0, 5);
    }
    if (!state.under && camera.position.y < 0) events.under();
    state.under = camera.position.y < 0;
    CUES.bursts.forEach((at, k) => {
      if (t < at || state.bursts > k) return;
      state.bursts = k + 1;
      const x = k === 0 ? 0.82 : -0.82;
      chunks.spit(x, 0, 30);
      puffs.ring(x, 0);
      events.burst(body.home + x);
    });
    if (t >= CUES.slam && !state.held) {
      state.held = true;
      events.grab(body.home);
    }
    const now = slabsBelow(t);
    while (state.opened < now) {
      storeys.open(state.opened);
      chunks.shatter(state.opened, 6.5);
      puffs.slab(state.opened);
      events.open(state.opened, body.home);
      state.opened += 1;
    }
  };
  return {
    group,
    get time() {
      return state.t;
    },
    get on() {
      return state.t >= 0;
    },
    get over() {
      return state.t >= CUES.over;
    },
    async rehearse() {
      const dim = lightEveryLayer(scene);
      group.visible = true;
      onLayer(holder, LAYERS.body);
      onLayer(arms.group, LAYERS.arms);
      await view.prepare(scene, camera);
      view.view(scene, camera, words.texture);
      onLayer(holder, LAYERS.world);
      dim();
      group.visible = false;
    },
    start() {
      state.t = 0;
      group.visible = true;
      lightEveryLayer(scene);
      onLayer(holder, LAYERS.body);
      onLayer(arms.group, LAYERS.arms);
      body.catch();
      eye.catch(camera);
      below.position.x = body.home;
    },
    update(dt) {
      state.t += dt;
      const { t } = state;
      cues(t);
      body.update(dt, t);
      arms.update(t, body, -state.opened * STOREY);
      chunks.update(dt, state.opened);
      puffs.update(dt);
      storeys.jolt(t);
      crowd.update(t);
      eye.update(dt, t, body.home, lens.grid.y, lens.shift);
      camera.updateMatrixWorld(true);
      lights.update(t, body.home, camera.position.y);
      look.time = t;
      look.chest.copy(body.chest);
      look.crumble =
        t < CUES.crumble
          ? 9
          : mix(0.95, 0, settle((t - CUES.crumble) / (CUES.gone - CUES.crumble)));
      const fall = (at: number): number => Math.max(0, t - at) ** 2 * 1.6;
      look.drop.set(fall(CUES.bursts[1]), fall(CUES.bursts[0]));
      holder.visible = t < CUES.gone + 0.1;
      heart.beat(t, body.chest, arms.grip, camera, lens.grid);
      words.tell(t, lens.grid, look.bubble);
    },
    present: () => view.view(scene, camera, words.texture),
    reset() {
      if (state.t < 0) return;
      Object.assign(state, FRESH);
      group.visible = false;
      holder.visible = true;
      onLayer(holder, LAYERS.world);
      body.release();
      storeys.reset();
      chunks.reset();
      puffs.reset();
      lights.off();
    },
    dispose() {
      view.dispose();
      words.dispose();
    },
  };
}

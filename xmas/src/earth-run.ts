import type * as THREE from "three";
import type { BodyWorld } from "./body";
import type { BurrowAudio, BurrowSample } from "./burrow-audio";
import type { Motion } from "./crawl";
import type { Descent } from "./descent";
import { createDescent } from "./descent";
import type { EarthBody } from "./earth-body";
import type { EarthKeys } from "./earth-keys";
import { earthKeys } from "./earth-keys";
import type { Ending } from "./ending/ending";
import type { Fall } from "./fall";
import type { Mine } from "./mine";
import type { MineAudio, MineSample } from "./mine-audio";
import type { Path } from "./path";
import type { Look, Portal } from "./portal";
import type { Stage } from "./stage";
import type { Posture, Strain } from "./strain";
import { createStrain } from "./strain";
import { createVignette } from "./vignette";
import type { Walker, WalkInput } from "./walk";
import { createWalker, walkInput } from "./walk";
import type { Zen } from "./zen";
import type { EffectSample, StepSample } from "./zen-steps";

export type EarthLive = {
  body: BodyWorld | null;
  ending: Ending | null;
  through: number;
  entering: boolean;
  clock: number;
  mine: MineAudio | null;
  under: BurrowAudio | null;
  burrowSamples: BurrowSample[];
  site: Mine | null;
  earth: EarthBody | null;
  fall: Fall | null;
  steady: boolean;
  buried: boolean;
  groundY: number;
  wedged: boolean;
  bodyYaw: number;
  motion: Motion;
  mineSamples: MineSample[];
  posture: Posture;
  audio: Zen | null;
  samples: StepSample[];
  effects: EffectSample[];
  last: number | null;
  ready: boolean;
  left: boolean;
};

export type Game = { stage: string; through: number; door: number; z: number };

export type EarthRun = {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly walker: Walker;
  readonly input: WalkInput;
  readonly look: Look;
  readonly keys: EarthKeys;
  readonly portal: Portal;
  readonly descent: Descent;
  readonly strain: Strain;
  readonly vignette: (strength: number, aspect: number) => void;
  readonly live: EarthLive;
  readonly game: Game;
};

export function freshLive(): EarthLive {
  return {
    body: null,
    ending: null,
    through: 0,
    entering: false,
    clock: 0,
    mine: null,
    under: null,
    burrowSamples: [],
    site: null,
    earth: null,
    fall: null,
    steady: false,
    buried: false,
    groundY: 0,
    wedged: false,
    bodyYaw: 0,
    motion: { pace: 1, lift: 0, bend: 0, roll: 0, sway: 0, drag: 0 },
    mineSamples: [],
    posture: {
      lift: 0,
      roll: 0,
      bend: 0,
      fov: 0,
      pace: 1,
      stride: 1,
      canRun: true,
      effort: 0,
      slump: 0,
      crawling: 0,
      rustle: 0,
      dim: 0,
      cue: null,
    },
    audio: null,
    samples: [],
    effects: [],
    last: null,
    ready: false,
    left: false,
  };
}

export type EarthShared = {
  readonly portal: Portal;
  readonly path: Path;
  readonly live: EarthLive;
  readonly game: Game;
};

export function createEarthRun(
  { renderer, scene, camera }: Pick<Stage, "renderer" | "scene" | "camera">,
  { portal, path, live, game }: EarthShared,
): EarthRun {
  const descent = createDescent(scene, camera, path);
  const strain = createStrain();
  const vignette = createVignette(scene);
  const input = walkInput();
  const walker = createWalker();
  walker.z = 0.5;
  const look: Look = { yaw: 0, pitch: 0.02 };
  Object.assign(window, {
    __earthLook: look,
    __earthCamera: camera,
    __earthWalker: walker,
    __earthLive: live,
  });
  const keys = earthKeys(look);
  return {
    renderer,
    scene,
    camera,
    walker,
    input,
    look,
    keys,
    portal,
    descent,
    strain,
    vignette,
    live,
    game,
  };
}

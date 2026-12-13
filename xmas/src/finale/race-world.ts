import type RAPIER from "@dimforge/rapier3d-compat";
import type * as THREE from "three";
import { NEARLY } from "../nearly";
import type { Bend } from "./bend";
import type { Keys } from "./keys";
import type { Acting } from "./race-act";
import { freshActing } from "./race-act";
import type { Blast } from "./race-blast";
import { type Chief, freshChief } from "./race-chief";
import type { Crowd } from "./race-crowd";
import { FINISH, type Hall, ROWS, TILE } from "./race-hall";
import type { Hazards } from "./race-hazards";
import type { Oxygen } from "./race-oxygen";
import type { RacePhysics } from "./race-physics";
import type { Plunge } from "./race-plunge";
import type { Props } from "./race-props";
import type { Racer } from "./race-racer";
import type { RaceSong } from "./race-song";
import type { Sparks } from "./race-sparks";
import { gather, type Spill } from "./race-spill";
import type { Sfx } from "./sfx";

export const LOOSE_RUN = ROWS * TILE - 0.5;

export type RaceRun = {
  go: number;
  started: boolean;
  dropped: number;
  time: number;
  won: boolean;
  falling: number;
  diving: boolean;
  spent: boolean;
  crossed: number;
  finished: Racer[];
  jolt: number;
  tug: number;
  ending: boolean;
  cut: boolean;
};

export type RaceWorld = {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly hall: Hall;
  readonly hazards: Hazards;
  readonly physics: RacePhysics;
  readonly props: Props;
  readonly crowd: Crowd;
  readonly player: Racer;
  readonly rivals: readonly Racer[];
  readonly racers: readonly Racer[];
  readonly bend: Bend;
  readonly bodies: readonly RAPIER.RigidBody[];
  readonly chairOf: ReadonlyMap<number, Racer | undefined>;
  readonly was: readonly THREE.Vector3[];
  readonly fell: Uint8Array;
  readonly keys: Keys;
  readonly state: RaceRun;
  readonly sfx: Sfx;
  readonly hit: (strength: number) => void;
  readonly chief: Chief;
  readonly acting: Acting;
  readonly spills: Spill[];
  readonly sparks: Sparks;
  readonly oxygen: Oxygen;
  readonly plunge: Plunge;
  readonly blast: Blast;
  readonly song: RaceSong;
};

export function freshRun(): RaceRun {
  return {
    go: 0,
    started: false,
    dropped: -1,
    time: 0,
    won: false,
    falling: 0,
    diving: false,
    spent: false,
    crossed: -1,
    finished: [],
    jolt: 0,
    tug: 0,
    ending: false,
    cut: false,
  };
}

export function probe({ player, rivals, hazards, crowd, props, chief, blast }: RaceWorld): object {
  return {
    player,
    rivals,
    hazards,
    crowd: crowd.places,
    props: props.list,
    blast,
    mood: () => chief.mood,
  };
}

const RUN_IN = 250;

export function lineUp(w: RaceWorld): void {
  const { racers, hazards, hall, fell, props, crowd, bodies, was, state } = w;
  const slots: [number, number][] = [
    [0.85, 0],
    [-0.65, -1.9],
    [1.2, -5.5],
    [-0.9, -8],
  ];
  const from = NEARLY === "race" ? RUN_IN - FINISH : 0;
  racers.forEach((r, i) => {
    const [x, z] = slots[i] ?? [0, 0];
    Object.assign(r, {
      x,
      z: z + from,
      v: 0,
      dist: 0,
      wobble: 0,
      gauge: 1,
      thrust: 0,
      done: -1,
      target: x,
      struck: null,
      y: 0,
      shove: 0,
      lat: 0,
      struckAt: -1,
      out: false,
    });
  });
  gather(w);
  w.plunge.reset();
  w.sparks.reset();
  w.oxygen.reset();
  w.blast.reset();
  Object.assign(w.chief, freshChief());
  Object.assign(w.acting, freshActing());
  hazards.reset();
  hall.reset();
  fell.fill(0);
  props.reset();
  crowd.reset();
  racers.forEach((r, i) => {
    bodies[i]?.setTranslation({ x: r.x, y: 0, z: r.z }, true);
    was[i]?.set(r.x, 0, r.z);
  });
  state.finished = [];
  state.won = false;
  state.started = false;
  state.falling = 0;
  state.diving = false;
  state.spent = false;
  state.crossed = -1;
  state.jolt = 0;
  state.tug = 0;
  state.ending = false;
  state.cut = false;
}

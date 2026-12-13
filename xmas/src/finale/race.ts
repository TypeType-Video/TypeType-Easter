import * as THREE from "three";
import { atOnce, type Work } from "../core/slices";
import type { ScreenLook } from "../ending/screen";
import type { Person } from "../ending/staff";
import { createBend } from "./bend";
import type { Hud } from "./hud";
import { createKeys, LEFT, RIGHT } from "./keys";
import { freshActing } from "./race-act";
import { darkAt } from "./race-blackout";
import { createBlast } from "./race-blast";
import { createChair } from "./race-chair";
import { freshChief } from "./race-chief";
import { collide } from "./race-contacts";
import { createCrowd } from "./race-crowd";
import { createDress } from "./race-dress";
import { follow, revs } from "./race-duet";
import { fallThrough } from "./race-fall";
import { COLS, createHall, FINISH, ROWS } from "./race-hall";
import { createHazards } from "./race-hazards";
import { createOxygen } from "./race-oxygen";
import { movePack, wakeDoors } from "./race-pack";
import { createRacePhysics } from "./race-physics";
import { createPlunge } from "./race-plunge";
import { createProps } from "./race-props";
import { createRacer, drive, ignites, type Racer } from "./race-racer";
import { createRaceRoof, duskOf } from "./race-roof";
import type { RaceSong } from "./race-song";
import { createSparks } from "./race-sparks";
import { raceStage } from "./race-stage";
import { paceOf, TURNS } from "./race-turns";
import { showRaceHud, viewRace } from "./race-view";
import { freshRun, LOOSE_RUN, lineUp, probe, type RaceWorld } from "./race-world";
import type { Sfx } from "./sfx";

const BOOST = ["Space", "ShiftLeft", "ShiftRight"];

type RaceState = "on" | "won" | "gone";

export type Race = {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  free(): void;
  begin(go: number): void;
  update(
    dt: number,
    look: ScreenLook,
    hud: Hud,
    bar: number,
    floor: number | null,
    rest: number,
  ): RaceState;
};

export function* createRace(
  staff: { me: Person; chief: Person; nurse: Person; anesthetist: Person },
  people: readonly Person[],
  spectators: readonly Person[],
  sfx: Sfx,
  song: RaceSong,
  environment: THREE.Texture,
): Work<Race> {
  const hit = (strength: number): void => sfx.hit(strength);
  const { scene, camera } = raceStage(environment);
  const hall = yield* createHall();
  const hazards = createHazards();
  const physics = createRacePhysics();
  yield;
  const props = createProps(physics.world);
  yield;
  const crowd = createCrowd(physics.world, people);
  yield;
  const sparks = createSparks();
  const oxygen = createOxygen();
  const blast = createBlast();
  scene.add(
    hall.group,
    hazards.group,
    props.group,
    crowd.group,
    sparks.mesh,
    oxygen.group,
    blast.group,
    createDress(hazards.list.map((h) => ({ side: h.side, z: h.z }))),
  );
  yield;
  const player = createRacer(createChair(staff.me, 0x1f6f78), 0, 0);
  const rivals = [
    createRacer(createChair(staff.chief, 0xa8161f), 20.6, 1),
    createRacer(createChair(staff.nurse, 0xe0a020), 20.1, 2),
    createRacer(createChair(staff.anesthetist, 0x8a3fb0), 20.4, 3),
  ];
  const racers: Racer[] = [player, ...rivals];
  for (const r of racers) scene.add(r.chair.root);
  yield;
  const roof = createRaceRoof(spectators);
  hall.pit.group.add(roof.group);
  yield;
  const plunge = createPlunge(scene, camera, roof, racers);
  const bend = createBend(TURNS, FINISH + 200);
  yield* bend.adopt(scene);
  const bodies = racers.map(() => physics.chair());
  const chairOf = new Map(bodies.map((b, i) => [b.collider(0).handle, racers[i]]));
  const was = racers.map(() => new THREE.Vector3());
  const fell = new Uint8Array(ROWS * COLS);
  const keys = createKeys();
  const state = freshRun();
  const world: RaceWorld = {
    scene,
    camera,
    hall,
    hazards,
    physics,
    props,
    crowd,
    player,
    rivals,
    racers,
    bend,
    bodies,
    chairOf,
    was,
    fell,
    keys,
    state,
    sfx,
    hit,
    chief: freshChief(),
    acting: freshActing(),
    spills: [],
    sparks,
    oxygen,
    plunge,
    blast,
    song,
  };
  Object.assign(window, { __race: probe(world) });
  return {
    scene,
    camera,
    free() {
      physics.free();
      song.free();
    },
    begin(at) {
      lineUp(world);
      atOnce(bend.adopt(scene));
      state.go = at;
      state.dropped = 0;
    },
    update(dt, look, hud, bar, floor, rest) {
      state.time += dt;
      const count = state.go - bar;
      if (count <= 0 && !state.started) {
        state.started = true;
        song.play();
      }
      wakeDoors(world, dt);
      const steer = (keys.held(...RIGHT) ? 1 : 0) - (keys.held(...LEFT) ? 1 : 0);
      const want = !state.started ? 0 : state.falling > 0 ? player.v : paceOf(keys, state.won);
      const lit = ignites(state, keys.held(...BOOST), player.gauge) && state.started && !state.won;
      drive(player, dt, state.started && state.falling === 0 ? steer : 0, want, lit, hazards, hit);
      if (state.won && state.falling === 0) player.z = Math.max(player.z, -FINISH - LOOSE_RUN);
      movePack(world, dt);
      collide(world, dt);
      fallThrough(world, dt, floor, rest);
      follow(world);
      sparks.update(dt);
      blast.update(dt);
      oxygen.collect(world);
      scene.environmentIntensity = 0.5 - 0.4 * darkAt(player.z);
      hall.update(dt, state.time, player.z, duskOf(player.y));
      viewRace(world, dt, look, steer);
      showRaceHud(world, hud, count, floor);
      sfx.rocket(state.falling > 0 ? 0 : Math.max(player.thrust, revs(count)));
      keys.frame();
      return state.falling > 0 ? "gone" : state.won ? "won" : "on";
    },
  };
}

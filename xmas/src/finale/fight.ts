import * as THREE from "three";
import { settle } from "../core/ease";
import type { Work } from "../core/slices";
import type { ScreenLook } from "../ending/screen";
import type { Person } from "../ending/staff";
import { createBrain } from "./fight-ai";
import { exchange } from "./fight-blows";
import { createFightBody } from "./fight-body";
import { dragOff } from "./fight-drag";
import { createFace } from "./fight-face";
import { createHitFx } from "./fight-hit";
import { createFightHud } from "./fight-hud";
import { createLanding } from "./fight-landing";
import { createLimbs } from "./fight-limp";
import { createFighter, type Fighter } from "./fight-moves";
import { createFightPhysics } from "./fight-physics";
import { createRoom } from "./fight-room";
import type { FightSound } from "./fight-sound";
import { frameFight, poseFighters, tellFight } from "./fight-view";
import {
  CHIEF_HP,
  type FightWorld,
  FRESH_FIGHT,
  idlePad,
  judgeRound,
  pillMeshes,
  startFight,
} from "./fight-world";
import { createWreck } from "./fight-wreck";
import type { Hud } from "./hud";
import { createKeys } from "./keys";
import { createPixelLens, type Shot } from "./pixel-lens";
import { toonify } from "./toon";

type FightState = "on" | "won";

const GRAIN_IN = 2.4;
const STUNNED = 2;

export type Fight = {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  free(): void;
  begin(): void;
  readonly over: boolean;
  rehearse(): Promise<void>;
  present(shown: Shot): Shot;
  update(dt: number, look: ScreenLook, hud: Hud): FightState;
};

export function* createFight(
  me: Person,
  chief: Person,
  { sfx, song, cries, duel }: FightSound,
  renderer: THREE.WebGLRenderer,
  spectators: readonly Person[],
): Work<Fight> {
  const lens = createPixelLens(renderer);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040d3b);
  const camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.05, 200);
  const room = createRoom(spectators);
  yield;
  const physics = createFightPhysics();
  const wreck = createWreck(physics);
  yield;
  scene.add(room.group, physics.group, wreck.group);
  const bodies = [createFightBody(me), createFightBody(chief)];
  for (const b of bodies) scene.add(b.holder);
  yield;
  const you = createFighter();
  const him = createFighter();
  const fighters: Fighter[] = [you, him];
  const pillPool = pillMeshes(scene);
  const fx = createHitFx();
  scene.add(fx.group);
  Object.assign(window, { __fight: { me: you, chief: him, drag: () => drag.time } });
  const people = [me, chief];
  const w: FightWorld = {
    camera,
    room,
    physics,
    bodies,
    keys: createKeys(),
    you,
    him,
    fighters,
    pills: [],
    brain: createBrain(),
    pillPool,
    fx,
    live: { ...FRESH_FIGHT },
    limbs: createLimbs(
      people,
      fighters,
      bodies.map((b) => b.holder),
      physics,
    ),
    faces: people.map(createFace),
    lastHit: [-9, -9],
    held: new THREE.Vector3(),
    pad: idlePad(),
    blows: [],
    sfx,
    cries,
  };
  yield;
  const idle = idlePad();
  const pixelHud = createFightHud(lens);
  const said = { middle: "", dt: 0 };
  const { live } = w;
  const landing = createLanding(people, wreck);
  const holder = bodies[0]?.holder ?? scene;
  yield;
  const witnesses = spectators.slice(0, 4).map((person) => person.clone());
  yield;
  const drag = dragOff(w, renderer, scene, lens, me, holder, witnesses, wreck);
  scene.add(drag.group);
  yield;
  toonify(scene);
  return {
    scene,
    camera,
    free() {
      song.free();
      physics.free();
      lens.dispose();
      drag.dispose();
    },
    get over() {
      return drag.over;
    },
    async rehearse() {
      await lens.prepare();
      await drag.rehearse();
    },
    present(shown) {
      lens.amount = settle(live.clock / GRAIN_IN);
      pixelHud.draw(said.dt, you.hp / 100, him.hp / CHIEF_HP, said.middle, live.time);
      return drag.on ? drag.present() : lens.view(shown);
    },
    begin() {
      live.round = 1;
      drag.reset();
      startFight(w);
      song.play();
      landing.crash(w);
    },
    update(step, look, hud) {
      const dt = fx.pace(step);
      live.time += dt;
      live.clock += dt;
      const standing = live.lost < 0 && him.hp > 0;
      const fighting = landing.ready(w) && standing;
      exchange(w, dt, fighting, idle);
      if (fighting && you.hp <= 0) {
        live.lost = live.clock;
        sfx.ring();
      }
      const { ended, last } = judgeRound(w, step);
      if (standing && ended >= 0) song.choke();
      if (live.ended > STUNNED && !drag.on) {
        drag.start();
        w.limbs.free(0);
        song.sink();
        duel.drop(0);
      }
      live.open = settle(drag.time / 2);
      physics.step(dt);
      w.limbs.update(dt);
      poseFighters(w, dt, step, drag.on);
      if (drag.on) drag.update(duel.pace(drag.time, step));
      else frameFight(w, step, lens.grid.y, lens.shift);
      look.vignette = Math.max(look.vignette, 0.3 * (1 - settle((drag.time - 8) / 4)));
      said.middle = tellFight(w, hud, ended, last, drag.on);
      said.dt = dt;
      return drag.on ? "won" : "on";
    },
  };
}

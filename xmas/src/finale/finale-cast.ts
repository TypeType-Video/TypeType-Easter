import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { asset } from "../core/asset";
import { materialAs } from "../core/material-of";
import { drawReady } from "../core/prepare";
import { held } from "../core/rush";
import { breathe, inSlices } from "../core/slices";
import { createDuel, type Duel } from "../duel/duel";
import { loadPerson, loadRigged, type Person } from "../ending/staff";
import { createFight, type Fight } from "./fight";
import { giveEyes } from "./fight-face";
import type { FightSound } from "./fight-sound";
import type { View } from "./finale-live";
import { createRace, type Race } from "./race";
import type { RaceSong } from "./race-song";

const WALKERS = 14;

type FinaleCast = {
  readonly surgeon: Person;
  readonly nurse: Person;
  readonly anesthetist: Person;
  readonly intern: Person;
  readonly chief: Person;
  readonly me: Person;
  readonly walkers: readonly Person[];
};

function dressChief(person: Person): Person {
  person.root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const material = materialAs(node, THREE.MeshStandardMaterial);
    if (/mask/.test(material.name)) node.visible = false;
    if (/top-cloth/.test(material.name)) material.color.set(0xf2f2ee);
    if (/trousers-cloth/.test(material.name)) material.color.set(0x26282c);
    if (/cap-cloth/.test(material.name)) material.color.set(0xc8202c);
  });
  return person;
}

async function castFinale(): Promise<FinaleCast> {
  const [surgeon, nurse, anesthetist, intern, chief, me] = await Promise.all([
    loadPerson("surgeon"),
    loadPerson("nurse"),
    loadPerson("anesthetist"),
    loadPerson("intern"),
    loadPerson("surgeon").then(dressChief),
    loadRigged(asset("human/human.glb"), "fighter"),
  ]);
  const staff = [nurse, intern, anesthetist, surgeon] as const;
  const walkers = await several(WALKERS, (i) => staff[i % staff.length] ?? nurse);
  return { surgeon, nurse, anesthetist, intern, chief, me, walkers };
}

export async function roomLight(renderer: THREE.WebGLRenderer): Promise<THREE.Texture> {
  const lit = new RoomEnvironment();
  if (!held()) {
    const cube = new THREE.WebGLRenderTarget(1, 1);
    await drawReady(renderer, lit, [{ camera: new THREE.PerspectiveCamera(), target: cube }]);
    cube.dispose();
    await breathe();
  }
  return new THREE.PMREMGenerator(renderer).fromScene(lit, 0.04).texture;
}

async function several(count: number, who: (i: number) => Person): Promise<Person[]> {
  const people: Person[] = [];
  while (people.length < count) {
    await breathe();
    people.push(who(people.length).clone());
  }
  return people;
}

export type Trials = {
  readonly race: Race;
  readonly fight: Fight;
  readonly duel: Duel;
};

export async function stageTrials(
  renderer: THREE.WebGLRenderer,
  sound: FightSound,
  song: RaceSong,
  environment: THREE.Texture,
  early: (view: View) => void,
): Promise<Trials> {
  const { surgeon, nurse, anesthetist, intern, chief, me, walkers } = await castFinale();
  giveEyes(me, surgeon);
  const audience = [nurse, intern, anesthetist, surgeon, nurse] as const;
  const fans = (): Promise<Person[]> =>
    several(audience.length, (i) => audience[i % audience.length] ?? nurse);
  const race = await inSlices(
    createRace(
      { me: me.clone(), chief: dressChief(surgeon.clone()), nurse, anesthetist },
      walkers,
      await fans(),
      sound.sfx,
      song,
      environment,
    ),
  );
  early(race);
  const fight = await inSlices(createFight(me, chief, sound, renderer, await fans()));
  early(fight);
  await breathe();
  const duel = createDuel(sound.duel, sound.noises);
  return { race, fight, duel };
}

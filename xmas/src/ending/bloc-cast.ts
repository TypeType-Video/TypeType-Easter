import * as THREE from "three";
import { settle } from "../core/ease";
import { must } from "../core/must";
import { blendPose, loadPerson, type Person, type Pose, type Who } from "./staff";

const STAND: Pose = {
  "upperarm01.L": [0.12, -1, 0.1],
  "upperarm01.R": [-0.12, -1, 0.1],
  "lowerarm01.L": [0.05, -1, 0.25],
  "lowerarm01.R": [-0.05, -1, 0.25],
};
const WORK: Pose = {
  spine03: [0, 1, 0.3],
  spine01: [0, 1, 0.2],
  neck01: [0, 1, 0.45],
  head: [0, 0.75, 0.65],
  "upperarm01.L": [0.15, -0.75, 0.6],
  "upperarm01.R": [-0.15, -0.75, 0.6],
  "lowerarm01.L": [-0.25, -0.45, 1],
  "lowerarm01.R": [0.25, -0.45, 1],
};
const LEAN: Pose = {
  spine01: [0, 0.95, 0.3],
  spine03: [0, 0.8, 0.6],
  neck01: [0, 0.6, 0.8],
  head: [0, 0.25, 1],
  "upperarm01.L": [0.25, -0.75, 0.6],
  "upperarm01.R": [-0.25, -0.75, 0.6],
  "lowerarm01.L": [-0.4, -0.35, 0.85],
  "lowerarm01.R": [0.4, -0.35, 0.85],
};
const TRAY: Pose = {
  "upperarm01.L": [0.1, -1, 0.12],
  "upperarm01.R": [-0.1, -1, 0.12],
  "lowerarm01.L": [-0.08, 0.05, 1],
  "lowerarm01.R": [0.08, 0.05, 1],
  head: [0, 0.9, 0.4],
};
const GUILTY: Pose = {
  spine03: [0, 1, 0.12],
  neck01: [0, 1, 0.35],
  head: [0, 0.6, 0.8],
  "upperarm01.L": [0.05, -1, 0.3],
  "upperarm01.R": [-0.05, -1, 0.3],
  "lowerarm01.L": [-0.6, -0.35, 0.7],
  "lowerarm01.R": [0.6, -0.35, 0.7],
};
const BLAME: Pose = {
  spine03: [0, 1, 0.05],
  head: [0, 1, 0.15],
  "upperarm01.R": [-0.5, -0.2, 0.85],
  "lowerarm01.R": [-0.3, 0.1, 1],
  "upperarm01.L": [0.12, -1, 0.1],
  "lowerarm01.L": [0.05, -1, 0.25],
};

const PLACES: Record<Who, { at: [number, number]; facing: number }> = {
  anesthetist: { at: [0, -0.42], facing: 0 },
  surgeon: { at: [-0.55, 0.42], facing: Math.PI / 2 },
  nurse: { at: [0.6, 0.32], facing: -Math.PI / 2 },
  intern: { at: [1.25, 1.05], facing: Math.atan2(-1.25, -1.05) },
};
const TOWARD_INTERN = Math.atan2(1.25 + 0.55, 1.05 - 0.42);

export type Cast = {
  readonly people: Record<Who, Person>;
  pose(time: number, panic: number, blame: number): void;
  hands(who: Who, into: THREE.Vector3): THREE.Vector3;
};

export async function loadCast(scene: THREE.Scene): Promise<Cast> {
  const whos: Who[] = ["surgeon", "anesthetist", "nurse", "intern"];
  const loaded = await Promise.all(whos.map((w) => loadPerson(w)));
  const people: Record<Who, Person> = {
    surgeon: must(loaded[0], "surgeon"),
    anesthetist: must(loaded[1], "anesthetist"),
    nurse: must(loaded[2], "nurse"),
    intern: must(loaded[3], "intern"),
  };
  for (const w of whos) {
    const p = people[w];
    const place = PLACES[w];
    p.root.position.set(place.at[0], 0, place.at[1]);
    p.root.rotation.y = place.facing;
    scene.add(p.root);
  }
  const blend = blendPose;
  const left = new THREE.Vector3();
  return {
    people,
    pose(time, panic, blame) {
      const sway = 0.02 * Math.sin(time * 0.8);
      people.surgeon.root.rotation.y =
        PLACES.surgeon.facing + (TOWARD_INTERN - PLACES.surgeon.facing) * settle(blame);
      blend(people.surgeon, WORK, BLAME, settle(blame));
      people.anesthetist.root.position.z = PLACES.anesthetist.at[1] + 0.06 * settle(panic);
      blend(people.anesthetist, STAND, LEAN, settle(panic));
      blend(people.nurse, TRAY, TRAY, 0);
      blend(people.intern, GUILTY, GUILTY, 0);
      people.intern.root.rotation.y = PLACES.intern.facing + sway;
    },
    hands(who, into) {
      people[who].bone("wrist.L").getWorldPosition(left);
      people[who].bone("wrist.R").getWorldPosition(into);
      return into.add(left).multiplyScalar(0.5);
    },
  };
}

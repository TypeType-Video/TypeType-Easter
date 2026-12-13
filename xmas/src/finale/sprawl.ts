import * as THREE from "three";
import { blendPose, type Person, type Pose } from "../ending/staff";

const LAND_X = 1.75;
const HIPS = 0.28;

export const IMPACT = {
  eye: { y: 1.35, z: 6.6 },
  hips: HIPS,
  bodies: [-LAND_X, LAND_X],
  chairs: [
    { x: -2.95, z: -1.1 },
    { x: 2.75, z: -1.3 },
  ],
} as const;

const REACH: Pose = {
  spine01: [0, 1, -0.2],
  head: [0.15, 1, 0.3],
  "upperarm01.L": [0.9, 0.75, 0.25],
  "lowerarm01.L": [0.45, 1, 0.5],
  "upperarm01.R": [-1, 0.2, 0.3],
  "lowerarm01.R": [-0.7, 0.9, 0.4],
  "upperleg01.L": [0.35, -0.75, 0.65],
  "lowerleg01.L": [0.1, -0.8, -0.65],
  "upperleg01.R": [-0.4, -1, -0.15],
  "lowerleg01.R": [-0.2, -0.75, -0.7],
};
const KICK: Pose = {
  spine01: [0.1, 1, -0.05],
  head: [-0.15, 1, 0.25],
  "upperarm01.L": [1, 0.15, 0.35],
  "lowerarm01.L": [0.7, 0.85, 0.4],
  "upperarm01.R": [-0.9, 0.8, 0.2],
  "lowerarm01.R": [-0.4, 1, 0.45],
  "upperleg01.L": [0.4, -1, -0.2],
  "lowerleg01.L": [0.2, -0.75, -0.7],
  "upperleg01.R": [-0.35, -0.7, 0.7],
  "lowerleg01.R": [-0.1, -0.85, -0.6],
};
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const turn = new THREE.Quaternion();
const back = new THREE.Vector3();
const rests = new WeakMap<Person, number>();

function hipsOf(person: Person): number {
  const known = rests.get(person);
  if (known !== undefined) return known;
  const { y } = person.bone("root").position;
  rests.set(person, y);
  return y;
}

export function layOut(i: number, left: number, into: THREE.Quaternion): THREE.Quaternion {
  const hero = i === 0;
  into.setFromAxisAngle(Y, ((hero ? 1 : -1) * Math.PI) / 2 + left * (hero ? 2.2 : -2.6));
  const tumble = left * Math.PI * 2 * (hero ? 1.7 : -2.1);
  return into.multiply(turn.setFromAxisAngle(X, (hero ? -1 : 1) * (Math.PI / 2) + tumble));
}

export function chairTurn(i: number, left: number, into: THREE.Euler): THREE.Euler {
  const way = i === 0 ? 1 : -1;
  return into.set(1.15 - left * 13, way * (0.7 + left * 5), way * (0.5 + left * 4));
}

export function flail(
  person: Person,
  holder: THREE.Object3D,
  hips: THREE.Vector3,
  facing: THREE.Quaternion,
  time: number,
): void {
  holder.quaternion.copy(facing);
  holder.position.copy(hips).sub(back.set(0, hipsOf(person), 0).applyQuaternion(facing));
  holder.updateMatrixWorld(true);
  blendPose(person, REACH, KICK, 0.5 + 0.5 * Math.sin(time * 8.5));
}

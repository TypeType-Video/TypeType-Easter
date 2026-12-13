import * as THREE from "three";
import { blendPose, type Person, type Pose } from "../ending/staff";
import { createFlame } from "./chair-flame";
import { frameParts, SEAT } from "./chair-frame";
import { tankParts } from "./chair-tanks";
import { BIG, bigWheel, casterWheel, SMALL } from "./chair-wheels";

const SIT: Pose = {
  spine01: [0, 0.86, 0.48],
  "upperleg01.L": [0.08, -0.08, 1],
  "upperleg01.R": [-0.08, -0.08, 1],
  "lowerleg01.L": [-0.06, -1, 0.8],
  "lowerleg01.R": [0.06, -1, 0.8],
  "upperarm01.L": [0.34, -0.9, -0.42],
  "upperarm01.R": [-0.34, -0.9, -0.42],
  "lowerarm01.L": [0.02, -0.62, 0.8],
  "lowerarm01.R": [-0.02, -0.62, 0.8],
  "foot.L": [-0.08, -0.22, 0.97],
  "foot.R": [0.08, -0.22, 0.97],
  head: [0, 0.42, 0.9],
};
const TUCK: Pose = {
  spine01: [0, 0.6, 0.8],
  spine03: [0, 0.86, 0.4],
  head: [0, 0.46, 0.88],
  "upperarm01.L": [0.4, -0.95, -0.2],
  "upperarm01.R": [-0.4, -0.95, -0.2],
  "lowerarm01.L": [0, -0.7, 0.75],
  "lowerarm01.R": [0, -0.7, 0.75],
};

export type Chair = {
  readonly root: THREE.Group;
  readonly rider: Person | null;
  readonly hips: THREE.Vector3;
  tip(amount: number, side: number): void;
  roll(distance: number, thrust: number, lean: number, time: number): void;
};

const HUB = [0.3, 0.12] as const;
const CAST = [0.225, -0.31] as const;
const METAL = new THREE.MeshStandardMaterial({ color: 0xccd2d8, metalness: 0.85, roughness: 0.24 });
const CLOTH = new THREE.MeshStandardMaterial({ color: 0x23272e, roughness: 0.72 });
const FOAM = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.6 });
const TYRE = new THREE.MeshStandardMaterial({ color: 0x1a1b1e, roughness: 0.88 });

export function createChair(rider: Person | null, color: number): Chair {
  const root = new THREE.Group();
  const frame = new THREE.Group();
  root.add(frame);
  const paint = new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.28 });
  const skins = { paint, metal: METAL, cloth: CLOTH, foam: FOAM, rubber: TYRE };
  frame.add(...frameParts(skins), ...tankParts(color, skins));
  const big = [-1, 1].map((side) => {
    const wheel = bigWheel(skins, side);
    const camber = new THREE.Group();
    camber.position.set(side * 0.3, HUB[0], HUB[1]);
    camber.rotation.z = side * 0.06;
    camber.add(wheel);
    frame.add(camber);
    return wheel;
  });
  const small = [-1, 1].map((side) => {
    const wheel = casterWheel(skins);
    wheel.position.set(side * CAST[0], SMALL, CAST[1]);
    frame.add(wheel);
    return wheel;
  });
  const flame = createFlame();
  frame.add(flame.group);
  const state = { hip: 0.95 };
  if (rider) {
    rider.rest();
    rider.root.position.set(0, 0, 0);
    rider.root.rotation.y = Math.PI;
    rider.root.updateMatrixWorld(true);
    state.hip = rider.bone("upperleg01.L").getWorldPosition(new THREE.Vector3()).y;
    root.add(rider.root);
  }
  return {
    root,
    rider,
    hips: rider ? rider.bone("root").position.clone() : new THREE.Vector3(),
    tip(amount, side) {
      const k = amount * amount;
      frame.rotation.z = -side * 1.5 * k;
      frame.rotation.y = side * 0.9 * amount;
      frame.position.y = 0.3 * k + 0.5 * Math.sin(Math.PI * amount);
    },
    roll(distance, thrust, lean, time) {
      for (const w of big) w.rotation.x = -distance / BIG;
      for (const w of small) w.rotation.x = -distance / SMALL;
      flame.burn(Math.max(0, thrust), time);
      if (!rider || lean < 0) return;
      blendPose(rider, SIT, TUCK, Math.min(1, Math.max(0, lean)));
      rider.root.position.set(0, SEAT + 0.135 - state.hip, 0.07);
    },
  };
}

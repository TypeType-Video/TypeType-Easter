import * as THREE from "three";
import { blendPose, type Person, type Pose } from "../ending/staff";
import { sewCloth } from "./crowd-cloth";
import { put } from "./crowd-poses";

type Spot = { x: number; y: number; z: number; yaw: number };

const SPOTS: readonly Spot[] = [
  { x: 4.3, y: 0.62, z: -1.0, yaw: -0.5 },
  { x: 5.1, y: 0.62, z: -1.05, yaw: -0.7 },
  { x: 3.4, y: 0.3, z: -0.85, yaw: -0.4 },
  { x: -5.6, y: 0, z: -2.05, yaw: 0.6 },
  { x: -4.7, y: 0, z: -1.85, yaw: 0.45 },
];

export type RoofCrowd = {
  readonly group: THREE.Group;
  cheer(amount: number): void;
  update(dt: number, time: number, at: THREE.Vector3): void;
};

const REACH = 0.7;
const TINY = /eyebrow|eyelash/i;

type Fan = {
  person: Person;
  spot: Spot;
  holder: THREE.Group;
  seed: number;
  beat: number;
  moved: { now: boolean };
};

function lazyBones(root: THREE.Object3D): { now: boolean } {
  const moved = { now: true };
  const skeletons = new Set<THREE.Skeleton>();
  root.traverse((node) => {
    if (node instanceof THREE.SkinnedMesh) skeletons.add(node.skeleton);
  });
  for (const skeleton of skeletons) {
    const update = skeleton.update.bind(skeleton);
    skeleton.update = () => {
      if (moved.now) update();
    };
  }
  return moved;
}

function stand(pose: Pose, time: number, seed: number): void {
  const sway = Math.sin(time * 1.3 + seed * 5);
  put(pose, "spine01", 0.04 * sway, 1, 0.05);
  put(pose, "head", 0.05 * sway, 1, 0.12);
  put(pose, "upperarm01.L", 0.16, -1, 0.08);
  put(pose, "lowerarm01.L", 0.08, -1, 0.25);
  put(pose, "upperarm01.R", -0.16, -1, 0.08);
  put(pose, "lowerarm01.R", -0.08, -1, 0.25);
}

function raise(pose: Pose, time: number, seed: number): void {
  const pump = Math.sin(time * 9 + seed * 3);
  put(pose, "upperarm01.L", 0.45, 0.85, 0.15 + 0.1 * pump);
  put(pose, "lowerarm01.L", 0.15, 1, 0.3 - 0.2 * pump);
  put(pose, "upperarm01.R", -0.45, 0.85, 0.15 - 0.1 * pump);
  put(pose, "lowerarm01.R", -0.15, 1, 0.3 + 0.2 * pump);
  put(pose, "head", 0, 1, 0.3);
}

function cullable(root: THREE.Object3D): void {
  root.updateMatrixWorld(true);
  root.traverse((node) => {
    if (!(node instanceof THREE.SkinnedMesh)) return;
    const material = Array.isArray(node.material) ? node.material[0] : node.material;
    if (TINY.test(material?.name ?? "")) node.visible = false;
    node.computeBoundingSphere();
    node.boundingSphere?.set(node.boundingSphere.center, node.boundingSphere.radius + REACH);
    node.frustumCulled = true;
  });
}

export function createRoofCrowd(people: readonly Person[]): RoofCrowd {
  const group = new THREE.Group();
  const fans: Fan[] = people.map((person, k) => {
    const spot = SPOTS[k % SPOTS.length] ?? { x: 0, y: 0, z: -2, yaw: 0 };
    const holder = new THREE.Group();
    holder.add(person.root);
    person.root.rotation.set(0, Math.PI, 0);
    holder.position.set(spot.x, spot.y, spot.z);
    holder.rotation.y = spot.yaw + Math.PI;
    group.add(holder);
    sewCloth(person.root);
    cullable(person.root);
    return { person, spot, holder, seed: k * 0.37, beat: k % 2, moved: lazyBones(person.root) };
  });
  const calm: Pose = {};
  const loud: Pose = {};
  const live = { excite: 0, hop: 0, beat: 0 };
  return {
    group,
    cheer(amount) {
      live.excite = Math.max(live.excite, amount);
      live.hop = Math.max(live.hop, amount);
    },
    update(dt, time, at) {
      live.excite = Math.max(0.18, live.excite - dt * 0.35);
      live.hop = Math.max(0, live.hop - dt * 2.5);
      live.beat = 1 - live.beat;
      for (const fan of fans) {
        fan.moved.now = fan.beat !== live.beat;
        if (!fan.moved.now) continue;
        stand(calm, time, fan.seed);
        stand(loud, time, fan.seed);
        raise(loud, time, fan.seed);
        const k = Math.min(1, Math.max(0, live.excite * (1.2 - fan.seed * 0.3)));
        blendPose(fan.person, calm, loud, k);
        const bounce = Math.abs(Math.sin(time * 8 + fan.seed * 6)) * 0.09 * live.hop;
        fan.holder.position.y = fan.spot.y + bounce;
        fan.holder.rotation.y =
          Math.PI + Math.atan2(at.x - fan.spot.x, -fan.spot.z) * 0.5 + fan.spot.yaw * 0.5;
      }
    },
  };
}

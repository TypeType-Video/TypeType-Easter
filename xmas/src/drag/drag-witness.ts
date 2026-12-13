import * as THREE from "three";
import { settle } from "../core/ease";
import { blendPose, type Person, type Pose } from "../ending/staff";
import { SLABS, STOREY } from "./drag-time";

const CALM: Pose = {
  spine01: [0, 1, 0.05],
  head: [0, 0, 1],
  "upperarm01.L": [0.25, -1, 0.15],
  "lowerarm01.L": [-0.1, -0.35, 0.9],
  "upperarm01.R": [-0.25, -1, 0.15],
  "lowerarm01.R": [0.1, -0.35, 0.9],
  "upperleg01.L": [0.1, -1, 0.05],
  "upperleg01.R": [-0.1, -1, -0.05],
};
const SCARED: Pose = {
  spine01: [0, 1, -0.4],
  head: [0, 0.5, 1],
  "upperarm01.L": [0.75, 0.5, 0.6],
  "lowerarm01.L": [-0.2, 1, 0.2],
  "upperarm01.R": [-0.75, 0.5, 0.6],
  "lowerarm01.R": [0.2, 1, 0.2],
  "upperleg01.L": [0.25, -0.75, 0.6],
  "lowerleg01.L": [0.05, -1, 0.1],
  "upperleg01.R": [-0.2, -1, -0.35],
  "lowerleg01.R": [-0.05, -1, -0.3],
};
const SPOTS = [
  { level: 1, x: 2.55, yaw: -1.2, deep: -0.4 },
  { level: 2, x: -2.35, yaw: 1.15, deep: -0.35 },
  { level: 3, x: 2.75, yaw: -1.1, deep: -0.2 },
  { level: 4, x: -2.6, yaw: 1.1, deep: -0.1 },
] as const;

export type Witnesses = {
  readonly group: THREE.Group;
  update(t: number): void;
};

export function createWitnesses(people: readonly Person[]): Witnesses {
  const group = new THREE.Group();
  const cast = SPOTS.flatMap((spot, i) => {
    const person = people[i % people.length];
    if (!person) return [];
    const holder = new THREE.Group();
    holder.add(person.root);
    group.add(holder);
    return [{ person, holder, spot }];
  });
  return {
    group,
    update(t) {
      for (const { person, holder, spot } of cast) {
        const age = t - (SLABS[spot.level - 1] ?? 0);
        holder.visible = age > -2.5 && age < 5;
        if (!holder.visible) continue;
        const jump = settle((age - 0.06) / 0.16);
        const hop = age > 0.06 && age < 0.4 ? Math.sin(((age - 0.06) / 0.34) * Math.PI) * 0.2 : 0;
        const away = Math.sign(spot.x) * 0.75 * settle((age - 0.06) / 0.4);
        holder.position.set(spot.x + away, -spot.level * STOREY + hop, spot.deep);
        holder.rotation.y = spot.yaw;
        blendPose(person, CALM, SCARED, jump - 0.12 * jump * Math.abs(Math.sin(t * 9)));
      }
    },
  };
}

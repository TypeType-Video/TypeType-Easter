import * as THREE from "three";
import { LOOKS } from "./drag-looks";
import { SLABS, STOREY } from "./drag-time";

const POWER = 6;
const SPOTS = [-3, 3] as const;

export type DragLights = {
  readonly group: THREE.Group;
  update(t: number, home: number, eye: number): void;
  off(): void;
};

function flicker(t: number, level: number): number {
  const age = t - (SLABS[level - 1] ?? 0);
  if (age < 0 || age > 0.7) return 1;
  return Math.sin(age * 61) * Math.sin(age * 23) > -0.1 ? 1 : 0.25;
}

export function createDragLights(): DragLights {
  const group = new THREE.Group();
  const lights = [0, 1].flatMap((pair) =>
    SPOTS.map((x) => {
      const light = new THREE.PointLight(0xffffff, 0, 8, 1.2);
      group.add(light);
      return { pair, x, light };
    }),
  );
  return {
    group,
    off() {
      for (const { light } of lights) light.intensity = 0;
    },
    update(t, home, eye) {
      const near = Math.max(1, Math.round(-eye / STOREY + 0.5));
      for (const { pair, x, light } of lights) {
        const level = near % 2 === pair ? near : near + 1;
        const look = LOOKS[level - 1];
        light.intensity = look && eye < 1.4 ? POWER * flicker(t, level) : 0;
        if (!look) continue;
        light.color.set(look.lamp);
        light.position.set(home + x, -level * STOREY + 2.5, 0.9);
      }
    },
  };
}

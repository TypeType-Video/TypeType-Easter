import * as THREE from "three";
import { clamp01, mix, settle } from "../core/ease";
import type { DragLook } from "./drag-lens";
import { CUES, HALF_BAR, pulse } from "./drag-time";

export const PILL_AT = { x: 0.5, y: 86 / 216 } as const;

export type Heart = {
  beat(
    t: number,
    chest: THREE.Vector3,
    grip: THREE.Vector3,
    camera: THREE.Camera,
    grid: THREE.Vector2,
  ): void;
};

export function createHeart(look: DragLook): Heart {
  const spot = new THREE.Vector3();
  const from = new THREE.Vector2();
  const thrown = (t: number, { x, y }: THREE.Vector2): void => {
    const p = clamp01((t - CUES.hurl) / (CUES.over - CUES.hurl));
    const dip = 0.2 * Math.sin(p * Math.PI) * (1 - p);
    const across = mix(from.x, PILL_AT.x, settle(p)) * x;
    look.pill.set(across, (mix(from.y, PILL_AT.y, settle(p)) + dip) * y, 1);
  };
  return {
    beat(t, chest, grip, camera, grid) {
      const age = t < CUES.heart ? -1 : (t - CUES.heart) % HALF_BAR;
      look.ring = age < 0 ? -9 : 0.3 + age * 6.5;
      look.beat = age < 0 ? 0 : Math.max(0, 1 - age * 1.3);
      if (t >= CUES.hurl) {
        thrown(t, grid);
        return;
      }
      spot.lerpVectors(chest, grip, settle((t - CUES.gone) / 0.35)).project(camera);
      from.set(spot.x * 0.5 + 0.5, 0.5 - spot.y * 0.5);
      const seen = settle((t - CUES.heart + 0.1) / 0.1);
      const big = mix(1.15 + 0.75 * pulse(t), 1 + 0.35 * pulse(t), settle((t - CUES.gone) / 0.5));
      look.pill.set(from.x * grid.x, from.y * grid.y, seen * big);
    },
  };
}

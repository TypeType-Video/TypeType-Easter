import type * as THREE from "three";
import { clamp, mix } from "../core/ease";
import type { Random } from "../core/random";
import type { Stomach } from "./stomach";

const AFLOAT = 0.3;

export type Floating = { x: number; y: number; z: number; size: number; deep: number };

export const depthOf = (random: Random): number => (random() < AFLOAT ? 0 : 0.06 + 0.88 * random());

export function drift(
  item: Floating,
  carried: number,
  dt: number,
  eye: THREE.Vector3,
  wake: THREE.Vector3,
  pylorusZ: number,
  stomach: Stomach,
  level: number,
): void {
  item.z -= carried * (0.5 + item.size);
  const away = Math.hypot(item.x - eye.x, item.y - eye.y, item.z - eye.z);
  const reach = 0.5 + item.size;
  const room = 0.34 + 1.2 * item.size;
  if (away < room) {
    const out = (room - away) / Math.max(away, 0.02);
    item.x += (item.x - eye.x) * out;
    item.z += (item.z - eye.z) * out;
  }
  if (away < 2 * reach) {
    const near = Math.exp(-((away / reach) ** 2));
    const shove = (dt * 0.5 * near) / Math.max(away, 0.05);
    item.x += (item.x - eye.x) * shove + wake.x * dt * 0.55 * near;
    item.z += (item.z - eye.z) * shove + wake.z * dt * 0.55 * near;
    if (item.deep > 0)
      item.deep = clamp(
        item.deep - ((item.y - eye.y) * shove + wake.y * dt * 0.55 * near) * 0.5,
        0.06,
        0.94,
      );
  }
  if (item.z < pylorusZ + 0.5) item.z += 2.2;
  const top = Math.min(level, stomach.ceilingY(item.z) - 0.22 - item.size);
  const bottom = stomach.floorY(item.z) + 0.22 + item.size;
  item.y = mix(top, Math.min(top, bottom), item.deep);
  const half = Math.max(0.08, stomach.halfWidthAt(item.z, item.y) - item.size - 0.2);
  const cx = stomach.centerX(item.z);
  item.x = cx + Math.max(-half, Math.min(half, item.x - cx));
}

import type * as THREE from "three";
import type { Mine } from "./mine";
import type { Zen } from "./zen";

export function useOpenings(
  site: Mine,
  camera: THREE.Camera,
  pressed: boolean,
  buried: boolean,
  audio: Zen | null,
  dt: number,
): boolean {
  const hatch = pressed && site.hatch.aimed(camera) && site.hatch.pull();
  if (hatch) audio?.play("creak", 0.8);
  if (site.hatch.update(dt)) audio?.play("close", 0.75);
  const door = buried && pressed && !hatch && site.door.aimed(camera) && site.door.pull();
  if (door) audio?.play("creak", 0.9);
  const swung = site.door.update(dt);
  if (swung === "gave") audio?.play("open", 0.8);
  if (swung === "closed") audio?.play("close", 0.75);
  return hatch || door;
}

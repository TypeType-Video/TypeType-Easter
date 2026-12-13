import type { Look } from "./portal";
import { WALK } from "./walk";

export const BOOST = 4;

export type EarthKeys = { pressed: boolean; boosted: boolean };

export function earthKeys(look: Look): EarthKeys {
  const keys: EarthKeys = { pressed: false, boosted: false };
  addEventListener("keydown", (event) => {
    if (event.code === "KeyE" && !event.repeat) keys.pressed = true;
    if (event.code === "Tab") {
      event.preventDefault();
      keys.boosted = true;
    }
  });
  addEventListener("keyup", (event) => {
    if (event.code === "Tab") keys.boosted = false;
  });
  addEventListener("mousemove", (event) => {
    if (document.pointerLockElement === null) return;
    look.yaw += event.movementX * WALK.mouseSensitivity;
    look.pitch = Math.max(
      -WALK.maxPitch,
      Math.min(WALK.maxPitch, look.pitch - event.movementY * WALK.mouseSensitivity),
    );
  });
  return keys;
}

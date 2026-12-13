import type { Look } from "./portal";
import { WALK } from "./walk";

export type EarthKeys = { pressed: boolean };

export function earthKeys(look: Look): EarthKeys {
  const keys: EarthKeys = { pressed: false };
  addEventListener("keydown", (event) => {
    if (event.code === "KeyE" && !event.repeat) keys.pressed = true;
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

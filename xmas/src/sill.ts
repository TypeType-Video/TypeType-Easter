import * as THREE from "three";
import { clamp, smooth } from "./core/ease";
import { DOOR_Z } from "./flesh-earth";
import type { Gap } from "./human/human-stance";
import type { Mine } from "./mine";

export const STEP_IN = 0.5;
export const PRONE_EYE = 0.17;
export const PRONE_ROLL = 0.18;
export const BODY_EXPOSURE = 0.8;
export const BODY_FOV = 70;
export const OVER = DOOR_Z - STEP_IN;
const FROM = DOOR_Z + 0.4;
const STOOP = 1.9;
const CROUCH = 0.4;
const LOW: Gap = { height: 0.7, width: 4 };
const TIGHT: Gap = { height: 0.5, width: 0.5 };

export function nearing(z: number): number {
  return smooth(clamp((FROM - z) / (FROM - OVER), 0, 1));
}

export function gapAt(z: number): Gap | null {
  if (z > DOOR_Z + STOOP) return null;
  return z > DOOR_Z + CROUCH ? LOW : TIGHT;
}

export function sillOf(site: Mine): THREE.Vector3 {
  return new THREE.Vector3(site.door.centerX, site.burrow.floorY(OVER), DOOR_Z);
}

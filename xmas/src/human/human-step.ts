import type * as THREE from "three";
import type { Imprint } from "./human-imprint";
import { keepInside, settleInside } from "./human-inside";
import type { JointAngles } from "./human-joints";
import type { Frame } from "./human-kinematics";
import { type Drive, type Ragdoll, STEP } from "./human-ragdoll";
import { keepOutOfSolids } from "./human-solid-out";
import type { Wall } from "./human-wall";

const MOST_STEPS = 6;

export function stepFixed(
  clock: { bank: number },
  dt: number,
  ragdoll: Ragdoll,
  wall: Wall,
  drives: readonly Drive[],
  haste: number,
): void {
  clock.bank = Math.min(clock.bank + dt, MOST_STEPS * STEP);
  while (clock.bank >= STEP) {
    ragdoll.step(STEP, drives, haste);
    keepInside(ragdoll, wall, false);
    keepOutOfSolids(ragdoll);
    clock.bank -= STEP;
  }
}

export type Placing = {
  readonly pelvis: Frame;
  readonly angles: JointAngles;
  readonly eye: THREE.Vector3;
};

export function placeBody(ragdoll: Ragdoll, wall: Wall, imprint: Imprint, at: Placing): void {
  ragdoll.place(at.pelvis, at.angles);
  imprint.read(ragdoll);
  wall.update(at.eye, true);
  settleInside(ragdoll, wall);
}

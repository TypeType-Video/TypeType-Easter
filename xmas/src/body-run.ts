import type { CortexLegs } from "./body-cortex";
import type { BodyParts } from "./body-parts";
import type { Crawl } from "./crawl";
import type { SoftEye } from "./soft-eye";
import type { Walker, WalkInput } from "./walk";
import type { Beat } from "./zones/heart";

export type Zone = "esophagus" | "stomach" | "intestine" | "liver" | "heart" | "cortex";

export const NECK_YAW = 1.3;
export const PRONE_PITCH = -0.95;

export type BodyState = {
  time: number;
  zone: string;
  carried: boolean;
  z: number;
  x: number;
  front: number;
  open: number;
  frames: number;
  done: boolean;
  passed: boolean;
  pylorus: number;
  squeezed: number;
  reflux: number;
  pinned: boolean;
  dark: number;
  white: number;
  loops: number;
  free: boolean;
};

export type BodyLive = {
  zone: Zone;
  beat: Beat;
  leading: Crawl | null;
  carriedFor: number;
  readonly gaze: SoftEye;
};

type BodyArms = {
  readonly crawl: Crawl;
  readonly paddle: Crawl;
  readonly creep: Crawl;
  readonly grip: Crawl;
  readonly cling: Crawl;
  readonly drift: Crawl;
  readonly seep: Crawl;
};

export type BodyRun = {
  readonly parts: BodyParts;
  readonly walker: Walker;
  readonly input: WalkInput;
  readonly look: { yaw: number; pitch: number };
  readonly live: BodyLive;
  readonly state: BodyState;
  readonly arms: BodyArms;
  readonly legs: CortexLegs;
  idle(active: Crawl, dt: number): void;
};

export function headingAlong(centerX: (z: number) => number, z: number): number {
  return Math.atan2(centerX(z - 0.5) - centerX(z + 0.5), 1);
}

import type * as THREE from "three";
import type { Surface } from "../surface";
import type { FloorShape } from "./human-floor";
import type { Swimming } from "./human-swim";

export type Gap = { readonly height: number; readonly width: number };

export type HumanStance = {
  readonly eye: THREE.Vector3;
  readonly ground: number;
  readonly floor?: FloorShape;
  readonly heading: number;
  readonly yaw: number;
  readonly pitch: number;
  readonly surface: Surface | null;
  readonly squeezing: boolean;
  readonly soft: number;
  readonly lying: boolean;
  readonly falling?: boolean;
  readonly gap?: Gap | null;
  readonly swimming?: Swimming | null | undefined;
};

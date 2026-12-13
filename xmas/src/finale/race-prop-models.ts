import type * as THREE from "three";
import { CARDBOARD, DARK, DASRI, GREY_PLASTIC, STEEL, WHITE, YELLOW } from "./race-prop-materials";
import { bin, bottle, drip, files, linen, plant, seat, sign, stool } from "./race-prop-parts";
import { box, stretcher, trolley } from "./race-prop-shapes";

export type Kind =
  | "trolley"
  | "stretcher"
  | "linen"
  | "yellowBin"
  | "greyBin"
  | "box"
  | "sign"
  | "drip"
  | "seat"
  | "plant"
  | "files"
  | "tool"
  | "pillow"
  | "bottle"
  | "stool";

type Shape = {
  readonly half: readonly [number, number, number];
  readonly at: readonly [number, number, number];
  readonly round?: number;
};
export type Model = {
  readonly mass: number;
  readonly shapes: readonly Shape[];
  build(): THREE.Object3D;
};

export const MODELS: Record<Kind, Model> = {
  trolley: { mass: 22, shapes: [{ half: [0.25, 0.46, 0.44], at: [0, 0.48, 0] }], build: trolley },
  stretcher: {
    mass: 45,
    shapes: [{ half: [0.34, 0.45, 0.96], at: [0, 0.47, 0] }],
    build: stretcher,
  },
  linen: { mass: 18, shapes: [{ half: [0.28, 0.6, 0.4], at: [0, 0.6, 0] }], build: linen },
  yellowBin: {
    mass: 4,
    shapes: [{ half: [0.18, 0.27, 0.18], at: [0, 0.27, 0], round: 0.17 }],
    build: () => bin(DASRI, YELLOW),
  },
  greyBin: {
    mass: 4,
    shapes: [{ half: [0.18, 0.27, 0.18], at: [0, 0.27, 0], round: 0.17 }],
    build: () => bin(GREY_PLASTIC, DARK),
  },
  box: {
    mass: 2.5,
    shapes: [{ half: [0.22, 0.17, 0.17], at: [0, 0.17, 0] }],
    build: () => box(0.44, 0.34, 0.34, CARDBOARD, 0, 0.17),
  },
  sign: { mass: 1.2, shapes: [{ half: [0.15, 0.3, 0.12], at: [0, 0.3, 0] }], build: sign },
  drip: {
    mass: 5,
    shapes: [
      { half: [0.2, 0.06, 0.2], at: [0, 0.06, 0] },
      { half: [0.02, 0.85, 0.02], at: [0, 0.95, 0] },
    ],
    build: drip,
  },
  seat: {
    mass: 6,
    shapes: [
      { half: [0.23, 0.25, 0.23], at: [0, 0.25, 0] },
      { half: [0.23, 0.2, 0.03], at: [0, 0.7, -0.22] },
    ],
    build: seat,
  },
  plant: {
    mass: 9,
    shapes: [{ half: [0.2, 0.45, 0.2], at: [0, 0.45, 0], round: 0.2 }],
    build: plant,
  },
  files: { mass: 1.5, shapes: [{ half: [0.12, 0.08, 0.16], at: [0, 0.08, 0] }], build: files },
  tool: {
    mass: 0.3,
    shapes: [{ half: [0.1, 0.012, 0.025], at: [0, 0.012, 0] }],
    build: () => box(0.2, 0.02, 0.05, STEEL, 0, 0.012),
  },
  bottle: {
    mass: 14,
    shapes: [{ half: [0.11, 0.67, 0.11], at: [0, 0.67, 0], round: 0.11 }],
    build: bottle,
  },
  stool: {
    mass: 5,
    shapes: [{ half: [0.2, 0.32, 0.2], at: [0, 0.32, 0], round: 0.2 }],
    build: stool,
  },
  pillow: {
    mass: 0.6,
    shapes: [{ half: [0.26, 0.06, 0.17], at: [0, 0.06, 0] }],
    build: () => box(0.52, 0.12, 0.34, WHITE, 0, 0.06),
  },
};

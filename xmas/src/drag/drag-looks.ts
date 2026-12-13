import type { Kind } from "../finale/race-prop-models";

export type Look = {
  readonly low: number;
  readonly high: number;
  readonly floor: number;
  readonly lamp: number;
  readonly door: number;
  readonly window: number;
  readonly flat: number;
  readonly things: readonly (readonly [Kind, number, number, number])[];
};

export const LOOKS: readonly Look[] = [
  {
    low: 0x3f8f78,
    high: 0xbd8b71,
    floor: 0x7793ba,
    lamp: 0xffe2b4,
    door: -3.5,
    window: 2.9,
    flat: 1,
    things: [
      ["stretcher", -2.3, -1.2, 1.5],
      ["drip", -1.5, -1.6, 0],
      ["trolley", 2.1, -1.2, 1.4],
      ["seat", 3.2, -1.4, 0.2],
      ["seat", 3.8, -1.4, -0.1],
      ["plant", -4.6, -1.4, 0],
    ],
  },
  {
    low: 0x33427f,
    high: 0x7793ba,
    floor: 0x44577f,
    lamp: 0xc9e6ff,
    door: 3.4,
    window: -2.9,
    flat: 0.6,
    things: [
      ["trolley", -2, -1.2, 1.6],
      ["bottle", -3.5, -1.5, 0],
      ["bottle", -3.8, -1.2, 0],
      ["linen", 2.1, -1.2, 0.4],
      ["stool", -2.8, -0.6, 0],
      ["drip", 4.4, -1.1, 0],
    ],
  },
  {
    low: 0x6d3647,
    high: 0xa66f5f,
    floor: 0x8e4a47,
    lamp: 0xff8a5c,
    door: -3.7,
    window: 2.7,
    flat: 0.4,
    things: [
      ["bottle", 1.9, -1.4, 0],
      ["bottle", 2.3, -1.2, 0],
      ["stretcher", -2.3, -1.2, 1.57],
      ["greyBin", 3.6, -1.2, 0],
      ["seat", 4.2, -1.2, 0.1],
    ],
  },
  {
    low: 0x827589,
    high: 0x827589,
    floor: 0x827589,
    lamp: 0xffffff,
    door: 3.3,
    window: -3,
    flat: 0.4,
    things: [
      ["stretcher", -2.4, -1.1, 1.57],
      ["drip", -3.9, -1, 0],
      ["seat", 2, -1.2, 0.3],
      ["trolley", 4.6, -1, 1.5],
    ],
  },
];

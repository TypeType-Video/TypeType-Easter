import { butterfly, daisy, tulip } from "./drawn-garden";
import { bells, dandelion, lavender, mushroom, tuft } from "./drawn-meadow";
import { cornflower, poppy, sunflower } from "./drawn-petals";
import { INK } from "./ink";

export const FLOWERS = {
  tuft: tuft(0.9, false),
  pink: daisy(INK.pink, INK.yellow, 7),
  purple: daisy(INK.purple, INK.orange, 6),
  white: daisy(INK.white, INK.yellow, 10),
  red: tulip(INK.red),
  rose: tulip("#ff8fbd"),
  gold: tulip("#ffc21f"),
  poppy,
  sunflower,
  cornflower,
  bells,
  lavender,
  dandelion,
  rye: tuft(1.5, true),
  mushroom,
  butterfly,
} as const;
export type Flower = keyof typeof FLOWERS;

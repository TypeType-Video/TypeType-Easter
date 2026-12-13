import { smoothstep } from "../core/ease";
import { fallen, feet, mouth } from "./depth";
import { things } from "./score";
import type { Thing } from "./thing";
import { BANG, BAR, BEAT, duelAt, heartAt, lastBefore, STEP } from "./time";
import { sing } from "./voices";

export const FOLDS = 6;
export const GRIPS = 10;

type Fold = { readonly x: number; readonly y: number; readonly z: number; readonly r: number };

export type Shape = {
  readonly fallen: number;
  readonly mouth: number;
  readonly chamber: number;
  readonly beat: number;
  readonly time: number;
  readonly cord: number;
  readonly open: number;
  readonly left: number;
  readonly right: number;
  readonly folds: readonly Fold[];
};

const closing = things.filter((thing) => thing.kind === "fold");

function foldAt(o: Thing, t: number, z: number, lamp: number): Fold {
  const turn = ((t - (o.pass - 2 * STEP)) / BEAT) * Math.PI * 2;
  const beat = (0.5 - 0.5 * Math.cos(turn)) ** 0.65;
  const clear = smoothstep(-lamp + 6, -lamp + 14, z);
  return {
    x: o.x * clear,
    y: o.y * clear,
    z,
    r: (0.75 + (o.r * 1.06 - 0.75) * beat) * clear + 6.2 * (1 - clear),
  };
}

export function shapeAt(t: number): Shape {
  const bar = t / BAR;
  const lamp = mouth(t);
  const foot = t - lastBefore(feet, t);
  const live = t < BANG ? 1 : 0;
  const folds = closing
    .map((o) => ({ o, z: fallen(t) - fallen(o.pass) }))
    .filter(({ z }) => z <= 7 && z >= -lamp + 5)
    .slice(0, FOLDS)
    .map(({ o, z }) => foldAt(o, t, z, lamp));
  return {
    fallen: fallen(t),
    mouth: lamp,
    chamber: live,
    beat: (foot < 1 ? Math.exp(-foot * 8.5) : 0) * (1 + 0.9 * heartAt(bar)) * live,
    time: t,
    cord: duelAt(bar),
    open: 5 + Math.min(9, 0.3 * Math.max(0, lamp)),
    left: sing(t, 0),
    right: sing(t, 1),
    folds,
  };
}

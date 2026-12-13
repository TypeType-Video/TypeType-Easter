import type { BodyRun } from "./body-run";
import { settle } from "./core/ease";
import { GASTRIC, type Liquid, MURK } from "./organ-body";

const SKIN = 0.14;

export type Dive = {
  readonly liquid: Liquid;
  readonly sunk: number;
  update(dt: number): void;
};

export function createDive(run: BodyRun): Dive {
  const { view, chyme, stomach, swim, whirl } = run.parts;
  const state = { sunk: 0 };
  const absorb = GASTRIC.clone();
  const murk = MURK.clone();
  const liquid = {
    level: stomach.liquidY,
    absorb,
    murk,
    get swimming() {
      return swim.prone ? null : swim.stroke;
    },
    get plunging() {
      return swim.plunging;
    },
  };
  return {
    liquid,
    get sunk() {
      return state.sunk;
    },
    update(dt) {
      const { zone } = run.live;
      const eye = view.eye.position;
      const inside = zone === "stomach";
      const leaving = zone === "intestine" && state.sunk > 0;
      if (zone === "intestine") whirl.empty(dt);
      liquid.level = chyme.levelAt(eye.x, eye.z);
      state.sunk = inside || leaving ? settle((liquid.level + 0.03 - eye.y) / 0.06) : 0;
      absorb.copy(GASTRIC).multiplyScalar(1 - state.sunk);
      murk.copy(MURK).multiplyScalar(1 - state.sunk);
      stomach.dived.value = state.sunk;
      view.dive(chyme.deep, (inside || leaving) && eye.y - liquid.level < SKIN);
    },
  };
}

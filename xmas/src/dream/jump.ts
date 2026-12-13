import { indices } from "../core/range";
import { wakeUp } from "./cross";
import type { Dream } from "./dream";
import { LOWER } from "./pool-size";
import { Z0 } from "./tube-size";
import { SHIFT } from "./valley-size";

export function jumpTo(d: Dream, where: string): void {
  const { live, player, nursery, white, tube, orbs } = d;
  if (where === "1") return;
  const take = (count: number): void => {
    for (const i of indices(0, count))
      Object.assign(orbs[i]?.state ?? {}, { held: "held", since: 9 });
  };
  nursery.warm();
  white.state.open = 1;
  white.state.swing = 1;
  if (where === "1b") {
    live.mode = "nursery";
    player.pos.set(0, 0, -91);
  }
  if (where === "2") {
    live.mode = "nursery";
    player.pos.set(1.6, 0, -23 - SHIFT);
    take(1);
  }
  if (where === "3") {
    take(2);
    live.mode = "tube";
    live.s = 0.6;
    player.pos.set(0, LOWER.y, Z0 - 0.6);
  }
  if (where === "3b") {
    take(2);
    live.mode = "tube";
    live.s = 27;
    tube.state.front = 27;
    tube.u.uFront.value = 27;
  }
  if (where === "4") {
    take(3);
    live.mode = "tube";
    live.s = 112;
    tube.state.front = 112;
    tube.u.uFront.value = 112;
  }
  if (where === "5") {
    take(4);
    live.mode = "feast";
    wakeUp(d);
  }
}

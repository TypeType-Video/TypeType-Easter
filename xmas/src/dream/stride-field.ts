import type { Dream } from "./dream";
import { pushOut } from "./solids";
import type { Want } from "./stride-fall";
import { YARD, Z0 } from "./tube-size";
import { ZC } from "./yard-size";

function stroll({ tube }: Dream, { dx, dz }: Want): number {
  const { turn, solids } = tube.field;
  const { here, edge } = turn;
  const ox = here.x;
  const oz = here.z;
  const most = YARD - 0.75;
  here.x += dx;
  here.z += dz;
  if (here.x > edge) {
    if (Math.abs(oz - ZC) < 0.43) here.z = Math.max(ZC - 0.4, Math.min(ZC + 0.4, here.z));
    else here.x = edge;
  }
  pushOut(here, solids);
  const r = Math.hypot(here.x - edge, here.z - ZC);
  if (r > most) {
    here.x = edge + ((here.x - edge) * most) / r;
    here.z = ZC + ((here.z - ZC) * most) / r;
  }
  return Math.hypot(here.x - ox, here.z - oz);
}

export function inField(d: Dream, want: Want): number {
  const { live, player, tube, audio } = d;
  const { turn } = tube.field;
  const way = turn.due();
  if (way) {
    turn.start(way);
    live.kick = 0.7;
  }
  const turning = turn.live.way !== 0;
  const walked = turning ? 0 : stroll(d, want);
  if (turning && turn.carry(want.dt, want.dx)) {
    player.knock(0.12, -0.9, 0);
    audio.step(0.3, -1, 0.7);
    audio.step(0.3, 1, 0.66);
  }
  turn.place(player.pos, player.basis);
  if (turn.live.angle === 0 && !turn.live.way && turn.here.x > tube.doorX + 0.5) {
    live.mode = "tube";
    live.s = Z0 - turn.here.z;
    live.x = turn.here.x;
  }
  return walked;
}

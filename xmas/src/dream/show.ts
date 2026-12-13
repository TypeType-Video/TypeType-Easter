import type { Dream } from "./dream";
import { atSea } from "./mode";
import { PLUG } from "./pool-size";
import { SHIFT } from "./valley-size";
import { W } from "./world";

const SHADED = new Set(["room", "nursery", "sink", "end"]);

function tint({ live }: Dream): void {
  const m = live.mode;
  if (m === "room" || m === "nursery" || m === "sink") return;
  W.uDayR.value = 1e4;
  W.uReach.value = 1e4;
  W.uL.value = m === "feast" ? 0.9 : 1;
  if (m === "feast") W.uTint.value.set(1, 0.87, 0.7);
  else W.uTint.value.set(1, 1, 1);
}

export function showPlaces(d: Dream): void {
  const { live, player, white, nursery, pool, haul, drain, tube, feast, rig } = d;
  const m = live.mode;
  const p = player.pos;
  const inTube = m === "tube";
  tint(d);
  white.group.visible = m === "room" || m === "end" || (m === "nursery" && p.z > -75);
  nursery.group.visible =
    (m === "room" && white.state.swing > 0.004) || m === "nursery" || (m === "sink" && p.y > -9);
  pool.group.visible =
    (m === "nursery" && p.z < -SHIFT - 9) || atSea(m) || (m === "fall" && drain.state.u < 16);
  pool.water.visible = pool.group.visible;
  haul.group.visible = inTube && live.s < 42;
  drain.well.visible =
    (m === "pool" && p.z < PLUG.z + 40) || m === "whirl" || m === "fall" || (inTube && live.s < 40);
  tube.group.visible =
    m === "fall" || inTube || m === "field" || (m === "feast" && feast.state.shut < 1);
  tube.seenFromField(m === "field" && tube.field.turn.live.way >= 0);
  tube.field.group.visible =
    m === "field" || (inTube && live.s > 14 && live.s < 52 && tube.state.open > 0.004);
  feast.group.visible = m === "feast" || (inTube && live.s > 86);
  feast.cap.visible = m === "feast";
  rig.shade(SHADED.has(m));
}

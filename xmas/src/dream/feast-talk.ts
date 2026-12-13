import type { Dream } from "./dream";
import { LANDINGS, sinceClink } from "./feast-drops";
import { FALLS } from "./feast-flood-size";
import { CLINK, TOAST } from "./feast-folk-acts";
import { FAR, type Guest, type Role, TABLE } from "./feast-folk-seats";
import { CRY, MUFFLED, SLIPS } from "./feast-folk-spill";

type Cue = { readonly long: number; readonly at: number; readonly loud: number };

const CUES: Readonly<Record<Role, Cue>> = {
  toast: { long: TOAST, at: CLINK, loud: 0.05 },
  eat: { long: 8.4, at: 4.9, loud: 0.035 },
  laugh: { long: 11.2, at: 1.3, loud: 0.06 },
  spill: { long: 2.9, at: 0.4, loud: 0.055 },
};

const passed = (before: number, now: number, cue: Cue): boolean =>
  Math.floor((before - cue.at) / cue.long) !== Math.floor((now - cue.at) / cue.long);

function from({ player }: Dream, guest: Guest, loud: number) {
  const dx = guest.side * FAR - player.pos.x;
  const dz = guest.z - player.pos.z;
  const way = Math.atan2(dx, -dz) - player.yaw;
  return {
    pitch: 92 + ((guest.beat * 37 + (guest.long ? 70 : 0)) % 90),
    loud: loud * Math.min(1, 46 / Math.hypot(dx, dz)),
    pan: Math.sin(way) * 0.7,
  };
}

function hearDrops({ player, audio }: Dream, before: number, now: number, quiet: number): void {
  if (now < CLINK) return;
  const [was, is] = [sinceClink(before), sinceClink(now)];
  for (const { x, z, when, size } of LANDINGS) {
    if (was >= when || is < when) continue;
    const [dx, dz] = [x - player.pos.x, z - player.pos.z];
    audio.plop({
      size,
      loud: (0.24 + 0.34 * size) * quiet * Math.min(1, 12 / Math.hypot(dx, dz)),
      pan: Math.sin(Math.atan2(dx, -dz) - player.yaw) * 0.7,
    });
  }
}

export function hearTable(d: Dream, before: { time: number; spilt: number }): void {
  const { feast, audio } = d;
  const { time, spilt, blank } = feast.state;
  const quiet = 1 - blank;
  const crossed = (at: number): boolean => before.spilt < at && spilt >= at;
  for (const guest of TABLE) {
    const clumsy = guest.role === "spill";
    if (clumsy && crossed(SLIPS)) audio.gasp(from(d, guest, 0.06));
    if (clumsy && crossed(CRY)) audio.yelp(from(d, guest, 0.12), MUFFLED - CRY);
    if (!clumsy && crossed(FALLS + 0.15)) audio.gasp(from(d, guest, 0.035));
  }
  if (crossed(FALLS - 0.25)) audio.gush();
  if (crossed(FALLS)) audio.plunge();
  if (crossed(FALLS + 1.4)) audio.gush();
  hearDrops(d, before.time, time, quiet);
  for (const guest of TABLE) {
    const cue = CUES[guest.role];
    if (!passed(before.time + guest.beat, time + guest.beat, cue) || quiet < 0.1) continue;
    const say = from(d, guest, cue.loud * quiet);
    if (guest.role === "laugh") audio.chuckle(say);
    else if (guest.role !== "spill" || spilt < 0) audio.murmur(say);
    if (guest.role === "toast" && guest.side > 0) audio.clink({ ...say, pan: 0 });
  }
}

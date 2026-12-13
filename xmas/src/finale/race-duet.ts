import { darkAt } from "./race-blackout";
import { LAST_STRETCH } from "./race-chief";
import { FINISH } from "./race-hall";
import type { RaceWorld } from "./race-world";

const SIDE_BY_SIDE = 1.3;
const APART = 4;

export function follow(w: RaceWorld): void {
  const { player, rivals, state, song, sfx } = w;
  const foe = rivals[0];
  if (!foe || !state.started) return;
  if (state.falling > 0) {
    song.lean(0, 0.25);
    song.fall();
    return;
  }
  if (!state.ending && -player.z > FINISH - LAST_STRETCH) {
    state.ending = true;
    song.last();
  }
  if (!state.cut && darkAt(player.z) > 0.1) {
    state.cut = true;
    sfx.bulb();
    sfx.rumble(0.45);
  }
  const gap = player.z - foe.z;
  const far = Math.max(0, Math.abs(gap) - SIDE_BY_SIDE) / APART;
  const side = Math.max(-0.7, Math.min(0.7, (foe.x - player.x) / Math.max(1.5, Math.abs(gap))));
  song.lean(state.won ? 0 : Math.sign(gap) * far, side);
}

export function revs(count: number): number {
  if (count <= 0) return 0;
  const beat = Math.ceil(count * 4) - count * 4;
  return 0.4 + 0.6 * Math.min(1, beat * 8) * (1 - beat) ** 1.5;
}

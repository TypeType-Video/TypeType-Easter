import * as THREE from "three";
import { indices } from "../core/range";
import { cascade, rattle } from "./collapse";
import { COLS, FINISH, HALF, ROWS, TILE } from "./race-hall";
import type { RaceWorld } from "./race-world";

const GIVE = 2.2;
const CHASE = 30;
const SOONEST = 0.8;
const PLUNGE = 4.9;
const spot = new THREE.Vector3();

export function fallThrough(w: RaceWorld, dt: number, floor: number | null, rest: number): void {
  const { hall, player, state, fell } = w;
  if (floor !== null) {
    hall.pit.show(true);
    const here = Math.max(0, (-FINISH - player.z) / TILE);
    if (state.crossed < 0 && player.z < -FINISH) state.crossed = state.time;
    const past = state.crossed < 0 ? 0 : state.time - state.crossed;
    const gone = Math.max(cascade(floor), Math.min(1, past / GIVE));
    const edge = cascade(floor) >= 1 ? ROWS : past * CHASE;
    const under = (past > SOONEST && rest < PLUNGE) || here > ROWS - 6;
    for (const r of indices(0, ROWS))
      for (const c of indices(0, COLS)) {
        const i = r * COLS + c;
        if (fell[i]) continue;
        const rag =
          3 * Math.abs(Math.sin(c * 12.9 + r * 4.1)) + (1.5 * Math.abs(c - COLS / 2)) / COLS;
        const ahead =
          r > here + 4 && Math.abs(Math.sin(c * 7.7 + r * 2.3)) < 0.24 * Math.min(1, past * 1.5);
        const beneath = under && r > here - 2 && r < here + 4;
        if (r + rag > edge && !ahead && !beneath) continue;
        fell[i] = 1;
        const shake = beneath
          ? 0.15 + 0.15 * Math.abs(Math.sin(c * 3.3 + r))
          : rattle(gone, Math.abs(Math.sin(c * 3.3 + r)));
        hall.tiles.drop(i, shake);
        if (Math.random() < 0.3) {
          hall.tileAt(c, r, spot);
          hall.crumble(spot.x, spot.z, shake + Math.random() * 0.4);
          hall.dust.puff(spot.x, 0.1, spot.z, 2);
        }
      }
    const row = Math.min(ROWS - 1, Math.floor(here));
    const col = Math.min(COLS - 1, Math.max(0, Math.floor((player.x + HALF) / TILE)));
    if (
      state.falling > 0 ||
      (under && state.won && player.z < -FINISH && hall.tiles.loose(row * COLS + col))
    )
      state.falling += dt;
  }
  if (state.falling > 0) {
    if (!state.diving) {
      state.diving = true;
      w.plunge.start(player.v, rest);
    }
    player.v = 0;
    w.plunge.move(state.falling, rest);
  }
  if (floor !== null) {
    spot.set(player.x, player.y, player.z);
    hall.pit.follow(spot, state.falling > 0);
  }
}

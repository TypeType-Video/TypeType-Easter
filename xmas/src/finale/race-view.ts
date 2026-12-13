import type { ScreenLook } from "../ending/screen";
import { t } from "../i18n";
import type { Hud } from "./hud";
import { perform } from "./race-act";
import type { Racer } from "./race-racer";
import { tumble } from "./race-spill";
import type { RaceWorld } from "./race-world";

const DROP = 1.6;
const DROP_G = 9.8;
const lift = { lift: 0 };

function before(a: Racer, b: Racer): boolean {
  if (a.out !== b.out) return b.out;
  if (a.done >= 0 && b.done >= 0) return a.done < b.done;
  if (a.done >= 0 || b.done >= 0) return a.done >= 0;
  return a.z < b.z;
}

function placeOf(racers: readonly Racer[], player: Racer): number {
  return racers.reduce((place, r) => (r !== player && before(r, player) ? place + 1 : place), 1);
}

function facePlayer(r: Racer, player: Racer): number {
  return Math.atan2(r.x - player.x, r.z - player.z);
}

export function viewRace(w: RaceWorld, dt: number, look: ScreenLook, steer: number): void {
  const { racers, player, state, camera, bend, sfx } = w;
  for (const r of racers) r.chair.root.position.set(r.x, r.y, r.z);
  for (const r of racers)
    r.chair.roll(
      r.dist,
      r.thrust,
      r.out || r === player || state.falling > 0 ? -1 : Math.min(1, r.v / 20),
      state.time,
    );
  for (const r of racers)
    r.chair.root.rotation.set(
      0,
      -r.lean * 0.15 + (r.out ? 0 : r.wobble * Math.sin(state.time * 30) * 0.4),
      r.out ? 0 : -0.045 * r.shove,
    );
  const gone = w.chief.first && w.rivals[0];
  if (gone) gone.chair.root.rotation.y = facePlayer(gone, player);
  tumble(w, dt);
  const shake = player.wobble * 0.05 * Math.sin(state.time * 41);
  const live = lift;
  live.lift = 0;
  if (state.dropped >= 0) {
    const was = state.dropped;
    state.dropped += dt;
    live.lift = Math.max(0, DROP - 0.5 * DROP_G * state.dropped * state.dropped);
    const landed = Math.sqrt((2 * DROP) / DROP_G);
    if (was < landed && state.dropped >= landed) sfx.thud(1);
    if (state.dropped >= landed)
      live.lift = -0.14 * Math.sin(Math.PI * Math.min(1, (state.dropped - landed) / 0.3));
    if (state.dropped >= landed + 0.3) state.dropped = -1;
  }
  state.jolt *= Math.exp(-5 * dt);
  state.tug *= Math.exp(-4 * dt);
  const sway = state.jolt * Math.cos((state.time - player.struckAt) * 16);
  camera.position.set(
    player.x + shake + sway * 0.05,
    1.22 + player.y + live.lift,
    player.z + 0.12 + state.tug * 0.25,
  );
  camera.rotation.set(
    -0.06 - Math.min(1.25, state.falling * 1.1),
    -player.lean * 0.04,
    -steer * 0.03 * (player.v / 20) +
      bend.path.curvature(-player.z) * player.v * 0.05 +
      shake -
      sway * 0.13,
  );
  camera.fov = 72 + 10 * player.thrust - 6 * state.tug;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  perform(w, dt);
  const dive = state.falling > 0 ? w.plunge.show(dt, state.falling, state.time) : 0;
  look.rush = Math.max(
    look.rush,
    (0.25 * Math.max(0, player.v - 14)) / 16 + 0.4 * player.thrust,
    0.45 * dive * (1 - dive),
  );
  look.vignette = Math.max(look.vignette, 0.3 + 0.5 * player.wobble);
}

export function showRaceHud(w: RaceWorld, hud: Hud, count: number, floor: number | null): void {
  const { racers, player, state } = w;
  const place = placeOf(racers, player);
  const full = Math.ceil(player.gauge * 8);
  const fuel = "■".repeat(full) + "□".repeat(8 - full);
  const middle =
    count > 1.5
      ? ""
      : count > 1
        ? "3"
        : count > 0.5
          ? "2"
          : count > 0
            ? "1"
            : count > -0.6
              ? t.raceGo
              : state.won && floor === null
                ? t.finished(state.finished.indexOf(player) + 1)
                : "";
  hud.set({
    left: state.won ? "" : `${t.rocket} ${fuel}`,
    right: state.won ? "" : `${t.ordinal(place)} / ${racers.filter((r) => !r.out).length}`,
    middle,
    under: "",
    foot: count > 0 ? t.raceFoot : "",
  });
}

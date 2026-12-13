import type { MusicClock } from "../music/clock";
import type { M1 } from "../music/m1";
import { REPRISES } from "../music/m1-reprises";
import type { FightSong } from "./fight-song";
import type { Trials } from "./finale-cast";
import { OUT, type Run, type Trial } from "./finale-live";
import type { Hud } from "./hud";

export function trialRuns(
  { race, fight }: Trials,
  hud: Hud,
  floor: (trial: Trial) => number | null,
  music: M1,
  clock: MusicClock,
  song: FightSong,
): Record<Exclude<Trial, "duel">, Run> {
  const rest = (): number => music.route?.left(clock.heard(), REPRISES.fight) ?? 0;
  return {
    race: {
      view: race,
      next: "fight",
      play: (dt, look, b) => {
        if (b >= REPRISES.race + OUT) song.rise(rest());
        return race.update(dt, look, hud, b, floor("race"), rest());
      },
    },
    fight: {
      view: fight,
      next: "duel",
      play: (dt, look) => {
        return fight.update(dt, look, hud);
      },
    },
  };
}

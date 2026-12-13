import { createNoises, type Noises } from "../duel/noise";
import { createDuelSong, type DuelSong } from "../duel/song";
import { createFightCries, type FightCries } from "./fight-cries";
import { createFightSong, type FightSong } from "./fight-song";
import type { Sfx } from "./sfx";
import type { TrialMix } from "./trial-mix";

export type FightSound = {
  readonly sfx: Sfx;
  readonly song: FightSong;
  readonly cries: FightCries;
  readonly duel: DuelSong;
  readonly noises: Noises;
};

export function createFightSound(ctx: AudioContext, mix: TrialMix, sfx: Sfx): FightSound {
  return {
    sfx,
    song: createFightSong(ctx, mix.music),
    cries: createFightCries(ctx, mix),
    duel: createDuelSong(ctx, mix.music),
    noises: createNoises(ctx, mix.effects),
  };
}

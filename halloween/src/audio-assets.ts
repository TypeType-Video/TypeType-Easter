import type { MusicTrack } from "./music-player";
export const SOUND_URLS = {
  hum: "./audio/sfx/hall-hum-loop.wav",
  clunk1: "./audio/sfx/hall-clunk-1.m4a",
  clunk2: "./audio/sfx/hall-clunk-2.m4a",
  clunk3: "./audio/sfx/hall-clunk-3.m4a",
  clunk4: "./audio/sfx/hall-clunk-4.m4a",
  powerDie: "./audio/sfx/power-die.m4a",
  flashlight: "./audio/sfx/flashlight-click.m4a",
  walk1: "./audio/steps/walk-1.m4a",
  walk2: "./audio/steps/walk-2.m4a",
  walk3: "./audio/steps/walk-3.m4a",
  walk4: "./audio/steps/walk-4.m4a",
  walk5: "./audio/steps/walk-5.m4a",
  walk6: "./audio/steps/walk-6.m4a",
  walk7: "./audio/steps/walk-7.m4a",
  walk8: "./audio/steps/walk-8.m4a",
  run1: "./audio/steps/run-1.m4a",
  run2: "./audio/steps/run-2.m4a",
  run3: "./audio/steps/run-3.m4a",
  run4: "./audio/steps/run-4.m4a",
  run5: "./audio/steps/run-5.m4a",
  run6: "./audio/steps/run-6.m4a",
  run7: "./audio/steps/run-7.m4a",
  run8: "./audio/steps/run-8.m4a",
} as const;

export type SoundName = keyof typeof SOUND_URLS;

export const BANK_CLUNKS: readonly SoundName[] = ["clunk1", "clunk3", "clunk2", "clunk4"];

export const WALK_STEPS: readonly SoundName[] = [
  "walk1",
  "walk2",
  "walk3",
  "walk4",
  "walk5",
  "walk6",
  "walk7",
  "walk8",
];

export const RUN_STEPS: readonly SoundName[] = [
  "run1",
  "run2",
  "run3",
  "run4",
  "run5",
  "run6",
  "run7",
  "run8",
];

export const MUSIC_LEVEL = 0.5;

export const MUSIC = {
  creepingDown: { url: "./audio/music/creeping-down.m4a", loopStart: 1, loopEnd: 111.5 },
  sickness: { url: "./audio/music/sickness.m4a", loopStart: 3, loopEnd: 145.4 },
  credits: {
    url: "./audio/music/spooky-scary-skeletons.m4a",
    loopStart: 0,
    loopEnd: 60.3,
  },
} as const satisfies Record<string, MusicTrack>;

const range = (prefix: string, count: number): string[] =>
  Array.from({ length: count }, (_, i) => `./audio/ambience/${prefix}-${i + 1}.m4a`);

export const AMBIENCE = {
  tvStatic: "./audio/ambience/tv-static.wav",
  crtOff: "./audio/sfx/crt-off.m4a",
  skinStretch: "./audio/sfx/skin-stretch.m4a",
  neckCracks: [1, 2, 3, 4, 5].map((n) => `./audio/sfx/neck-crack-${n}.m4a`),
  neckSnap: "./audio/sfx/neck-crack-heavy.m4a",
  doorCreak: "./audio/sfx/door-creak-slow.m4a",
  stairDraft: "./audio/ambience/stair-draft.wav",
  stoneSeal: "./audio/sfx/stone-seal.m4a",
  neonBuzz: "./audio/ambience/neon-buzz.wav",
  screenOn: "./audio/sfx/screen-on.m4a",
  easAlarm: "./audio/sfx/eas-alarm.m4a",
  babyCry: "./audio/nursery/baby-cry.m4a",
  aveMaria: "./audio/nursery/ave-maria.m4a",
  floorCreak: "./audio/nursery/floor-creak.m4a",
  plushDrop: "./audio/sfx/plush-drop.m4a",
  lampFlicker: "./audio/sfx/lamp-flicker.m4a",
  cave: range("cave", 23),
  metal: [...range("metal", 5), ...range("thud", 1)],
  door: range("door", 2),
  disc11: ["run", "mumble", "heart"].map((name) => `./audio/ambience/disc11-${name}.m4a`),
} as const;

export const DISTANT_POOL: readonly string[] = [
  ...AMBIENCE.cave,
  ...AMBIENCE.cave,
  ...AMBIENCE.metal,
  AMBIENCE.door[1] ?? "",
  ...AMBIENCE.disc11,
].filter(Boolean);
export const DISTANT_FILES: readonly string[] = [
  ...DISTANT_POOL,
  AMBIENCE.tvStatic,
  AMBIENCE.crtOff,
  AMBIENCE.skinStretch,
  ...AMBIENCE.neckCracks,
  AMBIENCE.neckSnap,
  AMBIENCE.doorCreak,
  AMBIENCE.stairDraft,
  AMBIENCE.stoneSeal,
  AMBIENCE.neonBuzz,
  AMBIENCE.screenOn,
  AMBIENCE.easAlarm,
  AMBIENCE.babyCry,
  AMBIENCE.aveMaria,
  AMBIENCE.floorCreak,
  AMBIENCE.plushDrop,
  AMBIENCE.lampFlicker,
  AMBIENCE.door[0] ?? "",
].filter(Boolean);

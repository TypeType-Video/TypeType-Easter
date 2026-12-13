import { BURROW_SOUNDS, type BurrowSample } from "./burrow-audio";
import { fetchSound } from "./core/sound-file";
import { MINE_SOUNDS, type MineSample } from "./mine-audio";
import type { EffectSample, StepSample } from "./zen-steps";

const STEPS = ["sfx/step"] as const;
const SOUNDS = [
  { name: "open", path: "sfx/door-open" },
  { name: "close", path: "sfx/door-close" },
  { name: "creak", path: "sfx/hinge-creak" },
] as const;

async function download(path: string): Promise<ArrayBuffer | null> {
  try {
    return await fetchSound(path);
  } catch (error) {
    console.warn(`Playing on without ${path}:`, error);
    return null;
  }
}

async function gather<T, S>(
  items: readonly T[],
  pathOf: (item: T) => string,
  wrap: (item: T, data: ArrayBuffer) => S,
): Promise<S[]> {
  const loaded = await Promise.all(items.map((item) => download(pathOf(item))));
  return items.flatMap((item, i) => {
    const data = loaded[i];
    return data ? [wrap(item, data)] : [];
  });
}

export type RoomSounds = { readonly samples: StepSample[]; readonly effects: EffectSample[] };

export async function roomSounds(): Promise<RoomSounds> {
  const [samples, effects] = await Promise.all([
    gather(
      STEPS,
      (path) => path,
      (_, data) => data,
    ),
    gather(
      SOUNDS,
      ({ path }) => path,
      ({ name }, data) => ({ name, data }),
    ),
  ]);
  return { samples, effects };
}

export type MineSounds = {
  readonly mineSamples: MineSample[];
  readonly burrowSamples: BurrowSample[];
};

export async function mineSounds(): Promise<MineSounds> {
  const [mineSamples, burrowSamples] = await Promise.all([
    gather(
      MINE_SOUNDS,
      (name) => `mine-sfx/${name}`,
      (name, data) => ({ name, data }),
    ),
    gather(
      BURROW_SOUNDS,
      (name) => `burrow-sfx/${name}`,
      (name, data) => ({ name, data }),
    ),
  ]);
  return { mineSamples, burrowSamples };
}

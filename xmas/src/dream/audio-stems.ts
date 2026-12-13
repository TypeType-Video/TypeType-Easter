import { fetchSound, soundUrl } from "../core/sound-file";
import { DROP_TAKES } from "./audio-drops";

export const STEMS = {
  toy: 19.2,
  chord: 19.2,
  lead: 19.2,
  drum: 19.2,
  "piscine-fond": 27.428571428571427,
  "piscine-keys": 27.428571428571427,
  "piscine-pouls": 27.428571428571427,
  "papier-fond": 54.4,
  "papier-piano": 54.4,
  "papier-chant": 54.4,
  valse: 29.76,
  coeur: 5.4,
} as const;
export type Stem = keyof typeof STEMS;
const STEM_NAMES: readonly Stem[] = [
  "toy",
  "chord",
  "lead",
  "drum",
  "piscine-fond",
  "piscine-keys",
  "piscine-pouls",
  "papier-fond",
  "papier-piano",
  "papier-chant",
  "valse",
  "coeur",
];
const STEPS = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `steps/walk-${i}`);
const stemUrl = (name: Stem): string => `dream/${name}`;

export function soundUrls(): Promise<string[]> {
  return Promise.all([...STEM_NAMES.map(stemUrl), ...STEPS, DROP_TAKES].map(soundUrl));
}

export async function loadSounds(ac: AudioContext) {
  const load = async (path: string): Promise<AudioBuffer> =>
    ac.decodeAudioData(await fetchSound(path));
  const names = STEM_NAMES;
  const buffers = new Map<Stem, AudioBuffer>();
  const steps: AudioBuffer[] = [];
  const sfx = new Map<string, AudioBuffer>();
  await Promise.all([
    load(DROP_TAKES).then((b) => sfx.set(DROP_TAKES, b)),
    ...names.map(async (n) => void buffers.set(n, await load(stemUrl(n)))),
    ...STEPS.map(async (url) => void steps.push(await load(url))),
    ...["door-open", "door-close", "hinge-creak"].map(
      async (n) => void sfx.set(n, await load(`sfx/${n}`)),
    ),
  ]);
  return { buffers, names, steps, sfx };
}

import { fetchSound } from "../core/sound-file";

const NAMES = [
  "ampoule",
  "blesse",
  "charge",
  "choix",
  "clac",
  "craque",
  "eclate",
  "frappe",
  "lourd",
  "noir",
  "plaque",
  "rate",
  "rayon",
  "recolle",
  "saut",
  "scalpel",
  "soin",
  "touchee",
  "valide",
  "voix-1",
  "voix-2",
  "voix-3",
] as const;

export type Noise = (typeof NAMES)[number];

export type Noises = {
  open(): Promise<void>;
  play(name: Noise, level?: number, pan?: number): void;
};

const LEVEL = 0.62;

export function createNoises(ctx: AudioContext, out: AudioNode): Noises {
  const buffers = new Map<Noise, AudioBuffer>();
  const load = async (name: Noise): Promise<void> => {
    const data = await fetchSound(`duel-audio/${name}`);
    buffers.set(name, await ctx.decodeAudioData(data));
  };
  const mute = (error: unknown): void => console.warn("A noise of the duel is muted", error);
  const state: { opening: Promise<unknown> | null } = { opening: null };
  return {
    async open() {
      state.opening ??= Promise.all(NAMES.map((name) => load(name).catch(mute)));
      await state.opening;
    },
    play(name, level = 1, pan = 0) {
      const buffer = buffers.get(name);
      if (!buffer) return;
      const source = new AudioBufferSourceNode(ctx, { buffer });
      const gain = new GainNode(ctx, { gain: LEVEL * level });
      source.connect(gain).connect(new StereoPannerNode(ctx, { pan })).connect(out);
      source.start();
    },
  };
}

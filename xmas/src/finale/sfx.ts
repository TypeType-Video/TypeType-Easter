import { fetchSound } from "../core/sound-file";
import type { TrialMix } from "./trial-mix";

export type Sfx = {
  hit(strength: number): void;
  guard(): void;
  swing(): void;
  hurt(): void;
  ring(): void;
  bulb(): void;
  door(level: number): void;
  crash(level: number): void;
  box(level: number): void;
  thud(level: number): void;
  oof(level: number): void;
  crack(level: number): void;
  rumble(level: number): void;
  rocket(level: number): void;
  blast(level: number): void;
};

const FILES = [
  ["hit", "finale-audio/hit"],
  ["guard", "finale-audio/guard"],
  ["swing", "finale-audio/swing"],
  ["bell", "finale-audio/bell"],
  ["bulb", "finale-audio/bulb"],
  ["rocket", "finale-audio/rocket"],
  ["door", "sfx/door-close"],
  ["crash", "finale-audio/crash"],
  ["box", "finale-audio/box"],
  ["thud", "finale-audio/thud"],
  ["oof1", "finale-audio/oof-1"],
  ["oof2", "finale-audio/oof-2"],
  ["oof3", "finale-audio/oof-3"],
  ["smash", "finale-audio/break"],
  ["boom1", "finale-audio/boom-1"],
  ["boom2", "finale-audio/boom-2"],
  ["boom3", "finale-audio/boom-3"],
] as const;

const BOOMS = ["boom1", "boom2", "boom3"] as const;

type Sound = (typeof FILES)[number][0];

export async function createSfx(ctx: AudioContext, mix: TrialMix): Promise<Sfx> {
  const buffers = new Map<Sound, AudioBuffer>();
  await Promise.all(
    FILES.map(([name, file]) =>
      fetchSound(file)
        .then((data) => ctx.decodeAudioData(data))
        .then((buffer) => buffers.set(name, buffer))
        .catch((error: unknown) => console.warn(`The ${name} sound is muted:`, error)),
    ),
  );
  const bus = new GainNode(ctx, { gain: 0.8 });
  bus.connect(mix.effects);
  const play = (name: Sound, level: number, rate: number): void => {
    const buffer = buffers.get(name);
    if (!buffer) return;
    const source = new AudioBufferSourceNode(ctx, { buffer, playbackRate: rate });
    const gain = new GainNode(ctx, { gain: level });
    source.connect(gain).connect(bus);
    source.start();
  };
  const roar = new GainNode(ctx, { gain: 0 });
  roar.connect(bus);
  const state: { engine: AudioBufferSourceNode | null; boom: number } = {
    engine: null,
    boom: 0,
  };
  const vary = (): number => 0.92 + Math.random() * 0.16;
  return {
    blast(level) {
      state.boom += 1;
      if (level < 0.01) return;
      mix.dip(level);
      play(BOOMS[state.boom % BOOMS.length] ?? "boom1", 1.15 * level, vary());
    },
    hit: (strength) => play("hit", 0.5 + 0.5 * strength, vary() * (1.15 - 0.25 * strength)),
    guard: () => play("guard", 0.7, vary()),
    swing: () => play("swing", 0.35, vary()),
    hurt: () => play("hit", 0.55, 1.4 * vary()),
    ring: () => play("bell", 0.6, 1),
    bulb: () => play("bulb", 0.7, vary()),
    door: (level) => play("door", Math.max(0, Math.min(1, level)), vary()),
    crash: (level) => play("crash", 0.8 * level, vary()),
    box: (level) => play("box", 0.8 * level, vary()),
    thud: (level) => play("thud", level, vary()),
    crack: (level) => play("smash", 0.3 * level, 1.5 + Math.random() * 0.5),
    rumble: (level) => play("crash", level, 0.5 * vary()),
    oof: (level) =>
      play(
        (["oof1", "oof2", "oof3"] as const)[Math.floor(Math.random() * 3)] ?? "oof1",
        level,
        vary(),
      ),
    rocket(level) {
      const buffer = buffers.get("rocket");
      if (level > 0.01 && !state.engine && buffer) {
        state.engine = new AudioBufferSourceNode(ctx, { buffer, loop: true });
        state.engine.connect(roar);
        state.engine.start(0, Math.random() * buffer.duration);
      }
      roar.gain.setTargetAtTime(0.7 * Math.max(0, level), ctx.currentTime, 0.06);
      if (level <= 0.01 && state.engine && roar.gain.value < 0.005) {
        state.engine.stop();
        state.engine = null;
      }
    },
  };
}

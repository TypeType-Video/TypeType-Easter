import { speaker } from "./pause";

const STEP_LEVEL = 0.4;

type StepKind = "walk" | "run";
export type StepSample = ArrayBuffer;
export type EffectName = "open" | "close" | "creak";
export type EffectSample = { name: EffectName; data: ArrayBuffer };

export type Footfall = {
  step(running: boolean, foot: number): void;
  play(name: EffectName, level?: number): void;
};

function decode(
  context: AudioContext,
  data: ArrayBuffer,
  use: (buffer: AudioBuffer) => void,
): void {
  context.decodeAudioData(data.slice(0)).then(use, (error: unknown) => {
    console.warn("A footstep or door sound could not be decoded:", error);
  });
}

export function createFootfall(
  context: AudioContext,
  preloaded: readonly StepSample[],
  sounds: readonly EffectSample[],
): Footfall {
  const steps = context.createGain();
  steps.gain.value = 0.8;
  steps.connect(speaker(context));
  const samples: Record<StepKind, AudioBuffer[]> = { walk: [], run: [] };
  for (const data of preloaded)
    decode(context, data, (b) => {
      samples.walk.push(b);
      samples.run.push(b);
    });
  const effects = new Map<EffectName, AudioBuffer>();
  for (const { name, data } of sounds) decode(context, data, (b) => effects.set(name, b));
  const last: { buffer: AudioBuffer | null } = { buffer: null };

  function pickFrom(pool: readonly AudioBuffer[]): AudioBuffer | undefined {
    const index = Math.floor(Math.random() * pool.length);
    const repeat = pool[index] === last.buffer && pool.length > 1;
    return pool[repeat ? (index + 1) % pool.length : index];
  }

  return {
    step(running, foot) {
      const buffer = pickFrom(samples[running ? "run" : "walk"]);
      if (!buffer) return;
      last.buffer = buffer;
      const now = context.currentTime;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = 0.94 + Math.random() * 0.12;
      const pan = context.createStereoPanner();
      pan.pan.value = foot * 0.1;
      const tail = context.createGain();
      tail.gain.setValueAtTime(STEP_LEVEL, now);
      tail.gain.setValueAtTime(STEP_LEVEL, now + 0.12);
      tail.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      source.connect(tail);
      tail.connect(pan);
      pan.connect(steps);
      source.start(now);
      source.stop(now + 0.25);
    },
    play(name, level = 1) {
      const buffer = effects.get(name);
      if (!buffer) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      const gain = context.createGain();
      gain.gain.value = level;
      source.connect(gain);
      gain.connect(steps);
      source.start();
    },
  };
}

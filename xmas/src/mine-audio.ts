import { clamp, smooth } from "./core/ease";
import type { LampSound } from "./lamps/lamps";
import { mineNoises } from "./mine-noises";
import { speaker } from "./pause";
import type { Posture } from "./strain";
import { farNotes } from "./traces/far-notes";

export const MINE_SOUNDS = [
  "ambience",
  "rumble",
  "drip",
  "breath",
  "pick",
  "creak",
  "rocks",
  "heart",
  "crawl",
  "cloth",
  "glass",
  "cord",
  "knock",
] as const;
type MineSound = (typeof MINE_SOUNDS)[number];
export type MineSample = { name: MineSound; data: ArrayBuffer };

export type MineAudio = {
  update(depth: number, body: Posture): void;
  bury(amount: number): void;
  startle(amount: number): void;
  tap(name: LampSound, level: number, pan: number): void;
};

type Loop = { gain: GainNode; source: AudioBufferSourceNode | null };

export function mineAudio(context: AudioContext, samples: MineSample[]): MineAudio {
  const buffers = new Map<MineSound, AudioBuffer>();
  const bus = context.createGain();
  bus.connect(speaker(context));
  const world = context.createGain();
  world.connect(bus);
  const loops = new Map<MineSound, Loop>();
  const state = { depth: 0, tight: 0, slump: 0, fright: 0, frightAt: 0, sung: false };

  const loop = (name: MineSound, through?: AudioNode): Loop => {
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(through ?? bus);
    const entry: Loop = { gain, source: null };
    loops.set(name, entry);
    return entry;
  };
  const distant = context.createBiquadFilter();
  distant.type = "lowpass";
  distant.frequency.value = 900;
  distant.connect(bus);
  const far = context.createBiquadFilter();
  far.type = "lowpass";
  far.frequency.value = 900;
  far.connect(world);
  for (const name of ["ambience", "rumble", "drip"] as const) loop(name, world);
  for (const name of ["breath", "crawl", "cloth"] as const) loop(name);
  loop("pick", far);

  for (const { name, data } of samples) {
    context.decodeAudioData(data.slice(0)).then(
      (buffer) => {
        buffers.set(name, buffer);
        const entry = loops.get(name);
        if (!entry) return;
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(entry.gain);
        source.start(context.currentTime, Math.random() * buffer.duration);
        entry.source = source;
      },
      () => undefined,
    );
  }

  const levels = new Map<MineSound, number>();
  const level = (name: MineSound, value: number, time = 0.5): void => {
    const entry = loops.get(name);
    if (!entry || Math.abs((levels.get(name) ?? -1) - value) < 0.005) return;
    levels.set(name, value);
    entry.gain.gain.setTargetAtTime(value, context.currentTime, time);
  };

  const once = (
    name: MineSound,
    amount: number,
    delay: number,
    pan: number,
    muffled: boolean,
    into?: AudioNode,
  ): void => {
    const buffer = buffers.get(name);
    if (!buffer) return;
    const at = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = 0.9 + Math.random() * 0.2;
    const gain = context.createGain();
    gain.gain.value = amount;
    const panner = context.createStereoPanner();
    panner.pan.value = pan;
    source.connect(gain);
    gain.connect(panner);
    panner.connect(into ?? (muffled ? distant : bus));
    source.start(at);
  };

  mineNoises({ context, state, once, level, near: world, far });

  const beat = (): void => {
    if (context.state === "closed") return;
    const fear = state.fright * Math.exp(-(context.currentTime - state.frightAt) / 7);
    const bpm = 62 + 40 * state.tight + 45 * fear + 18 * state.slump;
    const amount = Math.max(fear, state.slump) * 0.5;
    if (amount > 0.01) {
      once("heart", amount, 0, 0, true);
      once("heart", amount * 0.55, (0.3 * 60) / bpm, 0, true);
    }
    window.setTimeout(beat, 60000 / bpm);
  };
  window.setTimeout(beat, 1000);

  return {
    tap(name, level, pan) {
      if (level > 0.01) once(name, level, 0, pan, false);
    },
    startle(amount) {
      const fear = state.fright * Math.exp(-(context.currentTime - state.frightAt) / 7);
      state.fright = Math.min(1, Math.max(fear, amount));
      state.frightAt = context.currentTime;
    },
    bury(amount) {
      world.gain.setTargetAtTime(1 - 0.94 * amount, context.currentTime, 0.3);
    },
    update(nextDepth, body) {
      state.slump = body.slump;
      if (nextDepth > 0.3 && !state.sung) {
        state.sung = true;
        farNotes(context, world, 0.05);
      }
      level("crawl", 0.5 * body.crawling, 0.12);
      level("cloth", 0.32 * body.rustle, 0.15);
      const nextTight = body.effort;
      if (Math.abs(nextDepth - state.depth) < 0.003 && Math.abs(nextTight - state.tight) < 0.003)
        return;
      state.depth = nextDepth;
      state.tight = nextTight;
      level("ambience", 0.7 * smooth(clamp(state.depth * 1.2, 0, 1)));
      level(
        "rumble",
        0.55 * smooth(clamp((state.depth - 0.2) / 0.6, 0, 1)) * (0.7 + 0.5 * state.tight),
      );
      level("drip", 0.4 * smooth(clamp((state.depth - 0.3) / 0.5, 0, 1)));
      level("breath", 0.55 * state.tight ** 1.4, 0.8);
      const breath = loops.get("breath")?.source;
      breath?.playbackRate.setTargetAtTime(1 + 0.22 * state.tight, context.currentTime, 1.5);
    },
  };
}

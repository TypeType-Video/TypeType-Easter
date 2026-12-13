import { setAudio } from "./core/audio-state";
import { fetchSound } from "./core/sound-file";
import { juiceSounds, type Wetness } from "./juice/sounds";
import { speaker } from "./pause";
import { farNotes } from "./traces/far-notes";

const NAMES = [
  "heart-s1",
  "heart-s2",
  "gurgle-1",
  "gurgle-2",
  "gurgle-3",
  "groan",
  "squelch-1",
  "squelch-2",
  "plunge",
  "siphon",
  "tear-1",
  "tear-2",
] as const;
type Name = (typeof NAMES)[number];

export type BodyHearing = {
  zone: string;
  beat: { first: boolean; second: boolean };
  squeeze: number;
  stroke: number;
  dark: number;
  wet: Wetness;
  torn: number;
};

export type BodyAudio = {
  start(): void;
  stop(): void;
  update(dt: number, hearing: BodyHearing): void;
};

const NEAR: Record<string, number> = {
  esophagus: 0.12,
  stomach: 0.18,
  intestine: 0.22,
  liver: 0.35,
  heart: 1,
  cortex: 0.18,
};

const GUT: Record<string, number> = { esophagus: 0.35, stomach: 1, intestine: 0.75 };

export function bodyAudio(random: () => number): BodyAudio {
  const state: {
    context: AudioContext | null;
    mix: GainNode | null;
    muffle: BiquadFilterNode | null;
    gurgleIn: number;
    lastFirst: boolean;
    lastSecond: boolean;
    lastStroke: number;
    near: number;
    gut: number;
    torn: number;
    stopped: boolean;
    sung: boolean;
  } = {
    context: null,
    mix: null,
    muffle: null,
    gurgleIn: 3,
    lastFirst: false,
    lastSecond: false,
    lastStroke: 0,
    near: NEAR.esophagus ?? 0.12,
    gut: 0.35,
    torn: 0,
    stopped: false,
    sung: false,
  };
  const buffers = new Map<Name, AudioBuffer>();
  const wade = juiceSounds(random);
  const play = (name: Name, gain: number, rate = 1): void => {
    const buffer = buffers.get(name);
    if (!state.context || !state.mix || !buffer || gain <= 0.001) return;
    const source = state.context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const level = state.context.createGain();
    level.gain.value = gain;
    source.connect(level).connect(state.mix);
    source.start();
  };
  return {
    start() {
      if (state.stopped) return;
      if (state.context) {
        setAudio(state.context, "resume");
        return;
      }
      state.context = new AudioContext();
      state.muffle = state.context.createBiquadFilter();
      state.muffle.type = "lowpass";
      state.muffle.frequency.value = 900;
      state.muffle.Q.value = 0.4;
      state.mix = state.context.createGain();
      state.mix.gain.value = 0.9;
      state.mix.connect(state.muffle).connect(speaker(state.context));
      const ctx = state.context;
      for (const name of NAMES) {
        fetchSound(`body-audio/${name}`)
          .then((data) => ctx.decodeAudioData(data))
          .then((buffer) => buffers.set(name, buffer))
          .catch((error: unknown) => console.warn("sound not loaded", name, error));
      }
    },
    stop() {
      state.stopped = true;
      buffers.clear();
      const context = state.context;
      state.context = null;
      state.mix = null;
      state.muffle = null;
      context
        ?.close()
        .catch((error: unknown) => console.warn("The body sound did not close:", error));
    },
    update(dt, hearing) {
      if (!state.context || !state.muffle) return;
      const awake = 1 - hearing.dark;
      if (hearing.zone === "heart" && state.mix && !state.sung) {
        state.sung = true;
        farNotes(state.context, state.mix, 0.16);
      }
      state.muffle.frequency.setTargetAtTime(
        hearing.zone === "heart" ? 700 : 900 - 480 * hearing.wet.sunk,
        state.context.currentTime,
        hearing.wet.sunk > 0 ? 0.12 : 0.4,
      );
      const glide = 1 - Math.exp(-dt / 1.5);
      state.near +=
        ((NEAR[hearing.zone] ?? 0.15) * (1 + 1.6 * hearing.wet.sunk) * (0.25 + 0.75 * awake) -
          state.near) *
        glide;
      if (hearing.beat.first && !state.lastFirst) play("heart-s1", state.near, 0.92);
      if (hearing.beat.second && !state.lastSecond) play("heart-s2", state.near * 0.8, 0.95);
      state.lastFirst = hearing.beat.first;
      state.lastSecond = hearing.beat.second;
      state.gut += ((GUT[hearing.zone] ?? 0) - state.gut) * glide;
      state.gurgleIn -= dt * (1 + 2 * hearing.squeeze);
      if (state.gut > 0.05 && state.gurgleIn <= 0) {
        const pick = random();
        const groans = hearing.zone === "stomach" && pick < 0.2;
        if (groans) play("groan", 0.55 * state.gut, 0.85 + random() * 0.2);
        else
          play(
            pick < 0.47 ? "gurgle-1" : pick < 0.74 ? "gurgle-2" : "gurgle-3",
            (0.4 + 0.4 * hearing.squeeze) * state.gut,
            0.8 + random() * 0.35,
          );
        state.gurgleIn = 4 + random() * 8;
      }
      if (hearing.stroke > 0.6 && state.lastStroke <= 0.6)
        play(random() < 0.5 ? "squelch-1" : "squelch-2", 0.22 * awake, 0.85 + random() * 0.3);
      state.lastStroke = hearing.stroke;
      if (hearing.torn > 0.02 && state.torn <= 0.02) play("tear-1", 0.9, 0.7);
      if (hearing.torn > 0.4 && state.torn <= 0.4) play("tear-2", 1.1, 0.62);
      state.torn = hearing.torn;
      wade(hearing.wet, play);
    },
  };
}

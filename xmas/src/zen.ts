import { indices } from "./core/range";
import { speaker } from "./pause";
import { createChords } from "./zen-chords";
import { createFootfall, type EffectName, type EffectSample, type StepSample } from "./zen-steps";

const BELLS = [587.33, 659.25, 739.99, 880, 987.77, 1174.66, 1318.51, 1479.98];
const MUFFLED = 420;
const CLEAR = 18000;

export type Zen = {
  readonly context: AudioContext;
  step(running: boolean, foot: number): void;
  play(name: EffectName, level?: number): void;
  open(t: number): void;
  arrive(): void;
  sink(depth: number): void;
  stop(): void;
};

function noise(context: AudioContext, seconds: number, decay: number, channels = 2): AudioBuffer {
  const length = Math.round(context.sampleRate * seconds);
  const buffer = context.createBuffer(channels, length, context.sampleRate);
  for (const channel of indices(0, channels)) {
    const data = buffer.getChannelData(channel);
    for (const i of indices(0, length))
      data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** decay;
  }
  return buffer;
}

export function zen(preloaded: StepSample[], sounds: EffectSample[]): Zen {
  const context = new AudioContext();
  const now0 = context.currentTime;
  const master = context.createGain();
  master.gain.setValueAtTime(0, now0);
  master.gain.linearRampToValueAtTime(0.32, now0 + 6);
  const muffle = context.createBiquadFilter();
  muffle.type = "lowpass";
  muffle.frequency.value = MUFFLED;
  const level = context.createGain();
  level.gain.value = 1;
  master.connect(muffle);
  muffle.connect(level);
  const fade = context.createGain();
  level.connect(fade);
  fade.connect(speaker(context));
  const state = { sunk: 0 };
  const hall = context.createConvolver();
  hall.buffer = noise(context, 7, 3);
  const wet = context.createGain();
  wet.gain.value = 0.9;
  hall.connect(wet);
  wet.connect(master);
  const dry = context.createGain();
  dry.gain.value = 0.35;
  dry.connect(master);
  const send = (node: AudioNode, amount = 1): void => {
    node.connect(dry);
    const gain = context.createGain();
    gain.gain.value = amount;
    node.connect(gain);
    gain.connect(hall);
  };

  const tone = context.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 900;
  send(tone);
  const sweep = context.createOscillator();
  const depth = context.createGain();
  sweep.frequency.value = 0.05;
  depth.gain.value = 400;
  sweep.connect(depth);
  depth.connect(tone.frequency);
  sweep.start();

  const { voices, next: nextChord } = createChords(context, tone);

  const drone = context.createOscillator();
  const droneGain = context.createGain();
  drone.frequency.value = 73.42;
  droneGain.gain.value = 0.07;
  drone.connect(droneGain);
  send(droneGain, 0.5);
  drone.start();

  nextChord();
  const live = { chords: setInterval(nextChord, 12000), bellTimer: 0, opened: 0 };

  const shimmer = (now: number, frequency: number): void => {
    const pan = context.createStereoPanner();
    pan.pan.value = Math.random() * 1.8 - 0.9;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 5);
    gain.connect(pan);
    send(pan, 1.6);
    [1, 2.76, 5.4].forEach((ratio, index) => {
      const oscillator = context.createOscillator();
      oscillator.frequency.value = frequency * ratio;
      const partial = context.createGain();
      partial.gain.value = [1, 0.3, 0.1][index] ?? 0;
      oscillator.connect(partial);
      partial.connect(gain);
      oscillator.start(now);
      oscillator.stop(now + 5.2);
    });
  };
  const bell = (): void => {
    if (state.sunk < 0.12)
      shimmer(context.currentTime, BELLS[Math.floor(Math.random() * BELLS.length)] ?? 880);
    live.bellTimer = window.setTimeout(bell, 1800 + Math.random() * 4200);
  };
  live.bellTimer = window.setTimeout(bell, 3000);

  const feet = createFootfall(context, preloaded, sounds);

  return {
    context,
    step: feet.step,
    play: feet.play,
    open(t) {
      if (Math.abs(t - live.opened) < 0.004) return;
      live.opened = t;
      const now = context.currentTime;
      muffle.frequency.setTargetAtTime(
        MUFFLED * (CLEAR / MUFFLED) ** (t * Math.max(0, 1 - state.sunk * 2.2)),
        now,
        0.25,
      );
      level.gain.setTargetAtTime(1 + 0.7 * t, now, 0.25);
    },
    sink(depth) {
      if (Math.abs(depth - state.sunk) < 0.004) return;
      state.sunk = depth;
      const now = context.currentTime;
      fade.gain.setTargetAtTime(Math.max(0, 1 - depth * 1.6) ** 1.5, now, 0.4);
      muffle.frequency.setTargetAtTime(
        MUFFLED * (CLEAR / MUFFLED) ** (live.opened * Math.max(0, 1 - depth * 2.2)),
        now,
        0.4,
      );
      for (const { oscillators } of voices)
        for (const { node, cents } of oscillators)
          node.detune.setTargetAtTime(cents - depth * 70, now, 0.6);
      drone.detune.setTargetAtTime(-depth * 70, now, 0.6);
    },
    arrive() {
      clearInterval(live.chords);
      nextChord();
      live.chords = setInterval(nextChord, 12000);
      const now = context.currentTime;
      for (const [index, frequency] of [1174.66, 1479.98, 1760, 2349.32].entries())
        shimmer(now + index * 0.11, frequency);
    },
    stop() {
      clearInterval(live.chords);
      clearTimeout(live.bellTimer);
      void context.close();
    },
  };
}

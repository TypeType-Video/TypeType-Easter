import { speaker } from "../pause";
import { DROP_TAKES, makeDropSounds } from "./audio-drops";
import { makeHall, openRoar, openSea } from "./audio-rooms";
import { makeSplashes } from "./audio-splashes";
import { loadSounds, STEMS, type Stem } from "./audio-stems";
import { makeTable } from "./audio-table";
import { makeTvSounds } from "./audio-tv";
import { makeVoices } from "./audio-voices";
import { makeWax } from "./audio-wax";
import { pick } from "./pick";

export async function createAudio() {
  const ac = new AudioContext();
  const master = ac.createGain();
  const limit = ac.createDynamicsCompressor();
  const water = ac.createBiquadFilter();
  const dry = ac.createGain();
  limit.threshold.value = -8;
  limit.ratio.value = 6;
  master.gain.value = 1;
  water.type = "lowpass";
  water.frequency.value = 18000;
  water.Q.value = 0.3;
  water.connect(master);
  dry.connect(master);
  master.connect(limit).connect(speaker(ac));
  const {
    buffers,
    names,
    steps,
    sfx,
  }: {
    buffers: Map<
      | "toy"
      | "chord"
      | "lead"
      | "drum"
      | "piscine-fond"
      | "piscine-keys"
      | "piscine-pouls"
      | "papier-fond"
      | "papier-piano"
      | "papier-chant"
      | "valse"
      | "coeur",
      AudioBuffer
    >;
    names: readonly (
      | "toy"
      | "chord"
      | "lead"
      | "drum"
      | "piscine-fond"
      | "piscine-keys"
      | "piscine-pouls"
      | "papier-fond"
      | "papier-piano"
      | "papier-chant"
      | "valse"
      | "coeur"
    )[];
    steps: AudioBuffer[];
    sfx: Map<string, AudioBuffer>;
  } = await loadSounds(ac);
  const hall = makeHall(ac, dry);
  const live = new Map<
    Stem,
    { gain: GainNode; sources: AudioBufferSourceNode[]; started: number }
  >();
  const want = new Map<Stem, number>();
  const state = { wobble: 0 };
  const at = ac.currentTime + 0.1;
  function start(
    n: Stem,
    when: number,
  ): { gain: GainNode; sources: AudioBufferSourceNode[]; started: number } {
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0, 0);
    gain.connect(n.startsWith("piscine") || n === "coeur" ? dry : water);
    const sources = (n === "valse" ? [0, 1] : [0]).map((k) => {
      const s = ac.createBufferSource();
      const g = ac.createGain();
      s.buffer = buffers.get(n) ?? null;
      s.loop = true;
      s.loopStart = 0.5;
      s.loopEnd = 0.5 + STEMS[n];
      g.gain.value = k ? 0 : 1;
      s.connect(g).connect(gain);
      s.start(when, 0.5);
      return s;
    });
    const l = { gain, sources, started: when };
    live.set(n, l);
    return l;
  }
  for (const n of ["toy", "chord", "lead", "drum"] as const) start(n, at);
  const { br, under, seaG } = openSea(ac, dry);
  const { hiss, blip, thud } = makeVoices(ac, dry, hall);
  const { roarG, roarF } = openRoar(ac, br, dry, hall);
  const makeSplashesPart = makeSplashes(
    hiss,
    blip,
    under,
    roarG,
    ac,
    roarF,
    thud,
    seaG,
    want,
    live,
    state,
  );
  return {
    ac,
    water,
    wax: makeWax(ac, dry, hall),
    ...makeSplashesPart,
    ...makeTable(ac, dry, hall),
    ...makeDropSounds(ac, dry, hall, sfx.get(DROP_TAKES) ?? null),
    ...makeTvSounds(ac, dry, hall),
    frame(dt: number): void {
      for (const [n, v] of want) {
        const state = { l: live.get(n) };
        if (!state.l) {
          if (v < 0.001) continue;
          const when = ac.currentTime + 0.02;
          const set = pick(n.split("-"), 0);
          if (n.includes("-")) for (const q of names) if (q.startsWith(set)) start(q, when);
          state.l = live.get(n) ?? start(n, when);
        }
        state.l.gain.gain.setTargetAtTime(v, ac.currentTime, Math.max(0.5, dt));
      }
    },
    step(level: number, foot: number, rate = 1): void {
      const s = ac.createBufferSource();
      const g = ac.createGain();
      const p = ac.createStereoPanner();
      s.buffer = steps[Math.floor(Math.random() * steps.length)] ?? null;
      s.playbackRate.value = rate * (0.94 + Math.random() * 0.12);
      p.pan.value = foot * 0.12;
      g.gain.value = level;
      s.connect(g).connect(p).connect(dry);
      p.connect(hall);
      s.start();
    },
    play(n: string, level = 0.6, rate = 1): void {
      const s = ac.createBufferSource();
      const g = ac.createGain();
      s.buffer = sfx.get(n) ?? null;
      s.playbackRate.value = rate;
      g.gain.value = level;
      s.connect(g).connect(dry);
      g.connect(hall);
      s.start();
    },
  };
}

import { times } from "../core/range";
import type { Graph } from "./m1-graph";
import type { Instruments } from "./m1-instruments";
import { mtof } from "./m1-kit";
import { STEP, type Step } from "./m1-score";

function padCutoff(s: Step): number {
  if (s.soft) return 650;
  if (s.peak) return 4200;
  if (s.climb) return 2600 + (s.written - 48) * 40;
  return Math.min(2800, 400 + s.written * 70);
}

function choirLevel(s: Step): number {
  if (s.written < 32 || s.pause) return 0.9;
  return s.peak ? 0.8 : 0.5;
}

function riserOf(s: Step): readonly [number, number, number] {
  return s.riser === 64 ? [300, 4200, 0.15] : [400, 3600, 0.11];
}

export function createPlayer(g: Graph, play: Instruments): (s: Step, t: number) => void {
  const { hit } = g.voices;
  const state = { snap: true };
  function voice(s: Step, t: number): void {
    const set = (p: AudioParam, v: number, tc: number): void => {
      if (state.snap) p.setValueAtTime(v, t);
      else p.setTargetAtTime(v, t, tc);
    };
    if (s.change || state.snap) {
      s.chord.forEach((m, j) => {
        const f = mtof(m - 12 + s.tr);
        for (const o of g.pad[j] ?? []) set(o.frequency, f, 0.2);
        for (const o of g.gatev[j] ?? []) set(o.frequency, f, 0.03);
        const sung = g.choir[j];
        if (sung) set(sung.frequency, f, 0.5);
      });
    }
    if (s.pos === 0 || state.snap) {
      set(g.padF.frequency, padCutoff(s), 1.4);
      set(g.bellF.frequency, s.soft ? 900 : Math.min(3000, 500 + s.written * 110), 0.8);
      set(g.choirIn.gain, choirLevel(s), 1);
      set(g.lead.gain, s.leadOn ? 1 : 0, 0.8);
      if (s.fall) set(g.bend.offset, -(s.written - 75) * 140, 0.6);
      else if (s.written === 80 || s.written < 72) set(g.bend.offset, 0, 0.1);
    }
    if (s.pos === 8 && s.pause) set(g.choirIn.gain, 1.1, 0.25);
  }
  function bends(s: Step, t: number): void {
    if (s.climb && !s.fall && s.written % 4 === 3 && s.pos === 12) {
      g.bend.offset.setValueAtTime(0, t);
      g.bend.offset.linearRampToValueAtTime(-350, t + STEP * 3);
      g.bend.offset.linearRampToValueAtTime(0, t + STEP * 4);
    }
    if (s.written === 79 && s.pos === 8) {
      g.bend.offset.cancelScheduledValues(t);
      g.bend.offset.setTargetAtTime(0, t, 0.3);
      play.riser(t, STEP * 8, 250, 2200, 0.09);
      g.choirIn.gain.setTargetAtTime(1.15, t, 0.4);
    }
  }
  function drums(s: Step, t: number): void {
    if (s.kick) play.kick(t);
    if (s.bass !== null) play.pluck(s.bass, t);
    if (s.hat) hit(t, "highpass", 8000, 0.7, 0.1, 0.05, g.drums);
    if (s.hiss) hit(t, "highpass", 9000, 0.7, s.hiss, 0.015, g.drums);
    if (s.clap) {
      hit(t, "bandpass", 1500, 0.6, 0.27, 0.05, g.drums);
      hit(t + 0.008, "bandpass", 1100, 0.8, 0.22, 0.06, g.drums);
    }
    const roll = s.roll;
    if (roll) {
      times(roll.hits, (r) => {
        hit(t + (r * STEP) / 2, "bandpass", roll.freq, 0.8, roll.level, 0.03, g.drums);
      });
    }
    if (s.fill) hit(t, "bandpass", 1500, 0.7, 0.25, 0.04, g.drums);
  }
  function synths(s: Step, t: number): void {
    if (s.tick) {
      hit(t, "bandpass", 2300, 9, 0.22 * s.tick, 0.02, g.drums);
      hit(t, "bandpass", 1150, 7, 0.1 * s.tick, 0.025, g.drums);
    }
    if (s.acid) {
      g.ao.frequency.setTargetAtTime(mtof(s.acid.note), t, 0.003);
      g.ae.gain.setValueAtTime(s.acid.accent ? 0.95 : 0.5, t);
      g.ae.gain.setTargetAtTime(0, t + STEP * 0.6, 0.02);
      g.acidF.frequency.setValueAtTime(s.acid.cutoff * (s.acid.accent ? 2.5 : 1.2), t);
      g.acidF.frequency.setTargetAtTime(s.acid.cutoff * 0.4, t, 0.06);
    }
    if (s.gate !== null) {
      g.gate.gain.setValueAtTime(s.gate ? 1 : 0, t);
      g.gate.gain.setTargetAtTime(0, t + STEP * 0.5, 0.02);
    }
    const lead = s.lead;
    if (lead !== null) for (const o of g.leadv) o.frequency.setTargetAtTime(mtof(lead), t, 0.06);
  }
  return (s, t) => {
    voice(s, t);
    bends(s, t);
    g.breathe?.(s, t);
    if (s.drop && !state.snap) play.drop(t);
    state.snap = false;
    if (s.riser) play.riser(t, STEP * s.riser, ...riserOf(s));
    for (const c of s.chips) play.chip(c.note, t, c.steps * STEP, c.level);
    if (s.bell) play.cowbell(t, s.bell.note, s.bell.level);
    if (s.answer !== null) play.cowbell(t, s.answer, 0.07);
    drums(s, t);
    if (s.sub) play.sub(t, s.sub.note, s.sub.steps * STEP);
    for (const k of s.keys) play.key(t, k.note, k.level, k.long);
    synths(s, t);
  };
}

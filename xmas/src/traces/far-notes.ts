const PHRASE = [
  [0, 70],
  [1.5, 68],
  [2, 66],
  [4, 65],
  [5.5, 66],
  [6, 68],
] as const;
const PACE = 0.62;
const RING = 2.6;
const TAIL = 5;
const PARTIALS = [
  [1, 1],
  [2.01, 0.28],
  [5.4, 0.06],
] as const;

export function farNotes(context: AudioContext, out: AudioNode, level: number, wait = 0): void {
  const far = context.createBiquadFilter();
  const hall = context.createDelay(1);
  const back = context.createGain();
  const mix = context.createGain();
  const first = context.currentTime + 0.4 + wait;
  far.type = "lowpass";
  far.frequency.value = 1700;
  hall.delayTime.value = 0.43;
  back.gain.value = 0.42;
  mix.gain.value = level;
  far.connect(mix).connect(out);
  far.connect(hall).connect(back).connect(hall);
  back.connect(mix);
  for (const [beat, note] of PHRASE) {
    const at = first + beat * PACE;
    for (const [ratio, part] of PARTIALS) {
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.frequency.value = 440 * 2 ** ((note - 69) / 12) * ratio;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(part, at + 0.012);
      gain.gain.setTargetAtTime(0, at + 0.012, RING / (3 + ratio));
      tone.connect(gain).connect(far);
      tone.start(at);
      tone.stop(at + TAIL);
      tone.onended = () => {
        gain.disconnect();
        if (beat !== PHRASE.at(-1)?.[0]) return;
        back.disconnect();
        mix.disconnect();
      };
    }
  }
}

const CHORDS: number[][] = [
  [146.83, 220, 277.18, 329.63, 369.99],
  [196, 246.94, 293.66, 369.99, 440],
  [164.81, 246.94, 311.13, 369.99, 415.3],
  [130.81, 196, 246.94, 293.66, 329.63],
];

type Voice = { gain: GainNode; oscillators: { node: OscillatorNode; cents: number }[] };

export type Chords = { readonly voices: readonly Voice[]; next(): void };

export function createChords(context: AudioContext, into: AudioNode): Chords {
  const voices: Voice[] = (CHORDS[0] ?? []).map((frequency, index) => {
    const gain = context.createGain();
    gain.gain.value = 0;
    const pan = context.createStereoPanner();
    pan.pan.value = (index / 4) * 1.4 - 0.7;
    gain.connect(pan);
    pan.connect(into);
    const oscillators = [-5, 5].map((cents, k) => {
      const node = context.createOscillator();
      node.type = k ? "triangle" : "sine";
      node.frequency.value = frequency;
      node.detune.value = cents;
      node.connect(gain);
      node.start();
      return { node, cents };
    });
    return { gain, oscillators };
  });

  const played = { count: 0 };
  function next(): void {
    const notes = CHORDS[played.count % CHORDS.length] ?? [];
    const now = context.currentTime;
    voices.forEach(({ gain, oscillators }, index) => {
      const note = notes[index];
      if (note !== undefined)
        for (const { node } of oscillators) node.frequency.setTargetAtTime(note, now, 2.5);
      gain.gain.setTargetAtTime(0.035 + Math.random() * 0.02, now, 2);
    });
    played.count += 1;
  }
  return { voices, next };
}

import type * as THREE from "three";
import type { BurrowSound, Hearing } from "./burrow-audio";

type Runner = { source: AudioBufferSourceNode; gain: GainNode; panner: PannerNode; pace: number };

export function createScurry(
  context: AudioContext,
  place: (at: THREE.Vector3) => PannerNode,
  buffers: ReadonlyMap<BurrowSound, AudioBuffer>,
): Hearing["scurry"] {
  const runners = new Map<number, Runner>();

  function stop(id: number): void {
    const runner = runners.get(id);
    if (!runner) return;
    runner.gain.gain.setTargetAtTime(0, context.currentTime, 0.08);
    runner.source.stop(context.currentTime + 0.5);
    runner.source.onended = () => {
      runner.gain.disconnect();
      runner.panner.disconnect();
    };
    runners.delete(id);
  }

  function start(id: number, at: THREE.Vector3, buffer: AudioBuffer): Runner {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = context.createGain();
    gain.gain.value = 0;
    const panner = place(at);
    source.connect(gain);
    gain.connect(panner);
    source.start(context.currentTime, Math.random() * buffer.duration);
    const runner = { source, gain, panner, pace: -1 };
    runners.set(id, runner);
    return runner;
  }

  return (id, at, pace) => {
    if (!at) {
      stop(id);
      return;
    }
    const buffer = buffers.get("scurry");
    if (!buffer) return;
    const runner = runners.get(id) ?? start(id, at, buffer);
    const t = context.currentTime;
    runner.panner.positionX.value = at.x;
    runner.panner.positionY.value = at.y;
    runner.panner.positionZ.value = at.z;
    if (Math.abs(runner.pace - pace) <= 0.05) return;
    runner.pace = pace;
    runner.gain.gain.setTargetAtTime(0.9 * pace, t, 0.06);
    runner.source.playbackRate.setTargetAtTime(0.9 + 0.35 * pace, t, 0.1);
  };
}

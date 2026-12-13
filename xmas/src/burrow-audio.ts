import * as THREE from "three";
import { placeListener } from "./audio-listener";
import { createScurry } from "./burrow-scurry";
import { speaker } from "./pause";

export const BURROW_SOUNDS = ["earth", "squeak", "scurry", "bugs", "thud", "trickle"] as const;
export type BurrowSound = (typeof BURROW_SOUNDS)[number];
export type BurrowSample = { name: BurrowSound; data: ArrayBuffer };

export type Hearing = {
  skitter(at: THREE.Vector3, weight: number, heavy: boolean): void;
  squeak(at: THREE.Vector3): void;
  scurry(id: number, at: THREE.Vector3 | null, pace: number): void;
};

export type BurrowAudio = Hearing & {
  bury(amount: number): void;
  land(): void;
  listen(camera: THREE.Camera, buried: boolean): void;
};

const VOICES = 4;

type Voice = { panner: PannerNode; source: AudioBufferSourceNode | null; since: number };

export function burrowAudio(context: AudioContext, samples: BurrowSample[]): BurrowAudio {
  const buffers = new Map<BurrowSound, AudioBuffer>();
  const bus = context.createGain();
  bus.connect(speaker(context));
  const bed = context.createGain();
  bed.gain.value = 0;
  bed.connect(bus);
  const state: { bedSource: AudioBufferSourceNode | null; lastSkitter: number; buried: boolean } = {
    bedSource: null,
    lastSkitter: 0,
    buried: false,
  };
  for (const { name, data } of samples) {
    context.decodeAudioData(data.slice(0)).then(
      (buffer) => {
        buffers.set(name, buffer);
        if (name !== "earth") return;
        state.bedSource = context.createBufferSource();
        state.bedSource.buffer = buffer;
        state.bedSource.loop = true;
        state.bedSource.connect(bed);
        state.bedSource.start(context.currentTime, Math.random() * buffer.duration);
      },
      (error: unknown) => console.warn(`Burrow sound ${name} could not be decoded:`, error),
    );
  }

  const place = (
    at: THREE.Vector3,
    panner = new PannerNode(context, {
      panningModel: "HRTF",
      distanceModel: "inverse",
      refDistance: 0.35,
      rolloffFactor: 1.3,
    }),
  ): PannerNode => {
    panner.positionX.value = at.x;
    panner.positionY.value = at.y;
    panner.positionZ.value = at.z;
    panner.connect(bus);
    return panner;
  };
  const voices = Array.from(
    { length: VOICES },
    (): Voice => ({
      panner: place(new THREE.Vector3()),
      source: null,
      since: 0,
    }),
  );
  const voice = (at: THREE.Vector3, source: AudioBufferSourceNode): PannerNode => {
    const oldest = voices.reduce((a, b) => (b.since < a.since ? b : a));
    oldest.source?.stop();
    oldest.source = source;
    oldest.since = context.currentTime;
    return place(at, oldest.panner);
  };
  const once = (
    name: BurrowSound,
    amount: number,
    at: THREE.Vector3 | null,
    rate: number,
    length?: number,
    delay = 0,
  ): void => {
    const buffer = buffers.get(name);
    if (!buffer) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const gain = context.createGain();
    const start = context.currentTime + delay;
    source.connect(gain);
    gain.connect(at ? voice(at, source) : bus);
    source.onended = () => gain.disconnect();
    if (length === undefined) {
      gain.gain.value = amount;
      source.start(start);
      return;
    }
    const offset = Math.random() * Math.max(0, buffer.duration - length * rate);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(amount, start + 0.04);
    gain.gain.setValueAtTime(amount, start + length - 0.15);
    gain.gain.linearRampToValueAtTime(0, start + length);
    source.start(start, offset, length * rate + 0.05);
  };

  const head = new THREE.Vector3();
  const facing = new THREE.Vector3();
  const above = new THREE.Vector3();

  const trickle = (): void => {
    if (context.state === "closed") return;
    window.setTimeout(trickle, 9000 + Math.random() * 16000);
    if (!state.buried) return;
    above.set(head.x + (Math.random() - 0.5) * 2, head.y + 0.4, head.z + (Math.random() - 0.5) * 3);
    once("trickle", 0.35 + Math.random() * 0.3, above, 0.85 + Math.random() * 0.3);
  };
  window.setTimeout(trickle, 6000);

  return {
    bury(amount) {
      bed.gain.setTargetAtTime(0.6 * amount * amount, context.currentTime, 0.4);
    },
    land() {
      once("thud", 0.4, null, 0.92);
      once("trickle", 0.45, null, 1, undefined, 0.35);
    },
    listen(camera, deep) {
      state.buried = deep;
      camera.getWorldPosition(head);
      camera.getWorldDirection(facing);
      placeListener(context.listener, head, facing);
    },
    skitter(at, weight, heavy) {
      const now = context.currentTime;
      if (now - state.lastSkitter < 0.22) return;
      state.lastSkitter = now;
      once(
        "bugs",
        0.5 * weight,
        at,
        heavy ? 0.7 + Math.random() * 0.1 : 0.9 + Math.random() * 0.35,
        heavy ? 1.6 : 0.5 + Math.random() * 0.7,
      );
    },
    squeak(at) {
      once("squeak", 0.55, at, 0.95 + Math.random() * 0.15, 0.8 + Math.random() * 0.9);
    },
    scurry: createScurry(context, place, buffers),
  };
}

import { asset } from "../core/asset";
import { fetchSound } from "../core/sound-file";
import { letIn, speaker, wakeOnTouch } from "../pause";
import { whiteVeil } from "../respawn";
import type { Order } from "./orders";

declare const WAKE_WORKER: string;

const TALLEST = 1080;
const WIDEST = 3.5;
const LEVEL = 0.5;

export type Drawing = {
  share(value: number): void;
  finish(): Promise<void>;
  lift(seconds: number): void;
};

export function drawingUrls(): string[] {
  return [`./${WAKE_WORKER}`, asset("dream/wake.avif"), asset("dream/wake.json")];
}

async function scratch(): Promise<() => void> {
  const context = new AudioContext();
  letIn(context);
  wakeOnTouch(context);
  const sound = context.createBufferSource();
  const level = context.createGain();
  sound.buffer = await context.decodeAudioData(await fetchSound("sfx/crayon"));
  sound.loop = true;
  level.gain.setValueAtTime(0, context.currentTime);
  level.gain.linearRampToValueAtTime(LEVEL, context.currentTime + 0.5);
  sound.connect(level).connect(speaker(context));
  sound.start();
  return () => {
    level.gain.setTargetAtTime(0, context.currentTime, 0.08);
    sound.stop(context.currentTime + 0.6);
    sound.onended = () => void context.close();
  };
}

export function drawRoom(): Drawing {
  const veil = whiteVeil();
  const canvas = document.createElement("canvas");
  if (!("transferControlToOffscreen" in canvas))
    return { share: () => undefined, finish: () => Promise.resolve(), lift: veil.lift };
  const high = Math.min(TALLEST, Math.round(innerHeight * devicePixelRatio));
  canvas.height = high;
  canvas.width = Math.round(high * Math.min(WIDEST, innerWidth / innerHeight));
  canvas.style.cssText = "width:100%;height:100%;object-fit:cover;display:block";
  veil.node.append(canvas);
  const worker = new Worker(`./${WAKE_WORKER}`, { type: "module" });
  const drawn = new Promise<void>((done) => {
    worker.onmessage = () => done();
    worker.onerror = () => done();
  });
  const order = (value: Order, moved: Transferable[] = []): void =>
    worker.postMessage(value, moved);
  const page = canvas.transferControlToOffscreen();
  const full = (path: string): string => new URL(asset(path), location.href).href;
  order(
    {
      type: "draw",
      canvas: page,
      picture: full("dream/wake.avif"),
      names: full("dream/wake.json"),
    },
    [page],
  );
  const sound = scratch().catch(() => () => undefined);
  return {
    share: (share) => order({ type: "share", share }),
    async finish() {
      order({ type: "ready" });
      await drawn;
      (await sound)();
    },
    lift(seconds) {
      veil.lift(seconds);
      setTimeout(() => worker.terminate(), seconds * 1000 + 300);
    },
  };
}

import { drawCrayon } from "./crayon";
import type { Order } from "./orders";
import { type Dab, type Names, planRoom } from "./plan";
import { routeOf, type Step } from "./route";
import { makeSheet } from "./sheet";

const CALM = 3.4;
const SLOWEST = 0.004;
const BEFORE_READY = 0.97;
const LAST = 1.5;
const SETTLE = 0.45;
const REST: Dab = { at: [0.95, 0.8], wide: 0 };

const live = {
  aim: 0.3,
  done: 0,
  ready: false,
  last: 0,
  step: 0,
  part: 0,
  settled: 0,
  over: false,
};

function between(a: Dab, b: Dab, k: number): Dab {
  return {
    at: [a.at[0] + (b.at[0] - a.at[0]) * k, a.at[1] + (b.at[1] - a.at[1]) * k],
    wide: a.wide + (b.wide - a.wide) * k,
  };
}

function advance(dt: number): void {
  const rate = live.ready
    ? Math.max(0.12, (1 - live.done) / LAST + 0.05)
    : Math.max(SLOWEST, (live.aim - live.done) / CALM);
  live.done = Math.min(live.ready ? 1.001 : BEFORE_READY, live.done + rate * dt);
}

async function begin({ canvas, picture, names }: Extract<Order, { type: "draw" }>): Promise<void> {
  const [image, placed] = await Promise.all([
    fetch(picture)
      .then((found) => found.blob())
      .then((blob) => createImageBitmap(blob)),
    fetch(names).then((found): Promise<Names> => found.json()),
  ]);
  const { width, height } = canvas;
  const pen = canvas.getContext("2d");
  if (!pen) return;
  const sheet = makeSheet(image, width, height);
  const steps = routeOf(planRoom(placed, width / height / 2), REST);
  const tip = { at: REST, lift: 1 };

  const follow = (step: Step): boolean => {
    const before = steps[live.step - 1]?.end ?? 0;
    const part = Math.min(1, (live.done - before) / Math.max(1e-9, step.end - before));
    const here = between(step.from, step.to, part);
    if (step.drawn) sheet.draw(step.stroke, between(step.from, step.to, live.part), here);
    tip.at = here;
    tip.lift += ((step.drawn ? 0 : Math.sin(part * Math.PI)) - tip.lift) * 0.5;
    live.part = part < 1 ? part : 0;
    if (part >= 1) live.step += 1;
    return part >= 1;
  };

  const wobble = (now: number, step: Step | undefined): readonly [number, number] => {
    const reach = step?.drawn && step.stroke.kind === "name" ? step.to.wide * 0.34 : 0;
    return [
      sheet.x(tip.at.at[0] + Math.cos(now * 0.041) * reach * 0.3),
      sheet.y(tip.at.at[1] + Math.sin(now * 0.053) * reach),
    ];
  };

  const frame = (now: number): void => {
    const dt = Math.min(0.1, (now - (live.last || now)) / 1000);
    live.last = now;
    advance(dt);
    while (true) {
      const step = steps[live.step];
      if (!step || !follow(step)) break;
    }
    const step = steps[live.step];
    if (!step) {
      live.settled += dt / SETTLE;
      sheet.settle(Math.min(1, live.settled));
      tip.at = between(tip.at, REST, 0.12);
      tip.lift = 1;
    }
    pen.drawImage(sheet.canvas, 0, 0);
    drawCrayon(pen, height, wobble(now, step), step?.stroke.colour ?? "#f4c33c", tip.lift);
    if (live.settled < 1) requestAnimationFrame(frame);
    else {
      pen.drawImage(sheet.canvas, 0, 0);
      requestAnimationFrame(() => postMessage("drawn"));
    }
  };
  requestAnimationFrame(frame);
}

addEventListener("message", ({ data }: MessageEvent<Order>) => {
  if (data.type === "draw")
    begin(data).catch((error: unknown) => {
      console.warn("The room stays white:", error);
      postMessage("drawn");
    });
  else if (data.type === "ready") live.ready = true;
  else live.aim = data.share;
});

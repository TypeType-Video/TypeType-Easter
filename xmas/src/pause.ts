import { setAudio } from "./core/audio-state";
import { HOSTED, tellHost } from "./core/host";
import { lockPointer } from "./core/pointer-lock";
import { readStored, store } from "./core/storage";
import { t } from "./i18n";
import { forgetTrial } from "./resume";

const VOLUME = "noel-volume";

export type Where = {
  readonly zone: (query: URLSearchParams) => void;
  readonly retry: (() => void) | null;
};

export type Pause = {
  readonly on: boolean;
  start(): void;
};

const outputs = new Map<AudioContext, GainNode>();
const live = { volume: Math.min(1, Math.max(0, Number(readStored("local", VOLUME) ?? 1) || 0)) };

export function speaker(context: AudioContext): AudioNode {
  const state = { gain: outputs.get(context) };
  if (!state.gain) {
    state.gain = context.createGain();
    state.gain.gain.value = live.volume;
    state.gain.connect(context.destination);
    outputs.set(context, state.gain);
    if (only.size > 0 && !only.has(context)) setAudio(context, "suspend");
  }
  return state.gain;
}

const only = new Set<AudioContext>();

export function letIn(context: AudioContext): void {
  if (only.size > 0) only.add(context);
}

const HUSH = 2.5;

function forgetClosed(): void {
  for (const context of outputs.keys()) if (context.state === "closed") outputs.delete(context);
}

export function hush(...keep: AudioContext[]): void {
  forgetClosed();
  only.clear();
  for (const context of keep) only.add(context);
  for (const [context, gain] of outputs) {
    const now = context.currentTime;
    if (only.has(context)) {
      gain.gain.setTargetAtTime(live.volume, now, 0.05);
      continue;
    }
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + HUSH);
    setTimeout(() => {
      if (!only.has(context)) setAudio(context, "suspend");
    }, HUSH * 1000);
  }
}

export function hushFor(kept: AudioContext): void {
  hush(kept);
  setTimeout(() => {
    for (const context of outputs.keys())
      if (context !== kept && context.state !== "closed") void context.close();
  }, HUSH * 1100);
}

export function wakeOnTouch(ctx: AudioContext): void {
  const wake = (): void => {
    setAudio(ctx, "resume");
  };
  for (const touch of ["pointerdown", "keydown"] as const)
    addEventListener(touch, wake, { once: true });
}

export function createPause(where: () => Where): Pause {
  const menu = document.createElement("div");
  menu.className = "pause gone";
  menu.innerHTML = `<div class="pause-box" role="dialog" aria-label="${t.pause}"><p class="pause-title">${t.pause}</p>
<button type="button" data-act="resume">${t.resume}</button>
<label class="pause-volume">${t.volume}<input type="range" min="0" max="1" step="0.1" /></label>
<button type="button" data-act="zone">${t.restartZone}</button>
<button type="button" data-act="all">${t.restartAll}</button>${
    HOSTED
      ? `
<button type="button" data-act="leave">${t.leave}</button>`
      : ""
  }
<a class="pause-credits" href="./licenses/CREDITS.txt" target="_blank" rel="noopener">${t.credits}</a></div>`;
  document.body.append(menu);
  const slider = menu.querySelector("input");
  if (slider) {
    slider.value = String(live.volume);
    slider.style.setProperty("--level", String(live.volume));
    slider.addEventListener("input", () => {
      live.volume = Number(slider.value);
      slider.style.setProperty("--level", slider.value);
      store("local", VOLUME, String(live.volume));
      for (const [context, gain] of outputs)
        if (only.size === 0 || only.has(context))
          gain.gain.setTargetAtTime(live.volume, context.currentTime, 0.02);
    });
  }
  const track = { started: false, on: false };
  const held: AudioContext[] = [];

  const open = (): void => {
    if (track.on || !track.started) return;
    track.on = true;
    forgetClosed();
    for (const context of outputs.keys()) {
      if (context.state !== "running") continue;
      held.push(context);
      setAudio(context, "suspend");
    }
    menu.classList.remove("gone");
    menu.querySelector("button")?.focus();
  };
  const resume = (): void => {
    if (!track.on) return;
    track.on = false;
    for (const context of held.splice(0)) setAudio(context, "resume");
    menu.classList.add("gone");
  };
  const close = (): void => {
    resume();
    lockPointer();
  };

  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement === null) open();
    else resume();
  });
  for (const type of ["pointerdown", "mousedown", "click"] as const)
    menu.addEventListener(type, (event) => event.stopPropagation());
  addEventListener("keydown", (event) => {
    if (event.code !== "Escape" || !track.started) return;
    if (track.on) close();
    else open();
  });
  menu.addEventListener("click", (event) => {
    const act =
      event.target instanceof Element ? event.target.closest("button")?.dataset.act : undefined;
    if (act === "resume") close();
    else if (act === "leave") tellHost("over");
    else if (act === "zone") {
      const here = where();
      if (here.retry) {
        here.retry();
        close();
        return;
      }
      const query = new URLSearchParams();
      const kept = new URLSearchParams(location.search);
      if (kept.has("immortel")) query.set("immortel", "");
      here.zone(query);
      location.replace(`${location.pathname}?${query.toString().replace(/=(&|$)/g, "$1")}`);
    } else if (act === "all") {
      forgetTrial();
      location.replace(
        new URLSearchParams(location.search).has("immortel")
          ? `${location.pathname}?immortel`
          : location.pathname,
      );
    }
  });

  return {
    get on() {
      return track.on;
    },
    start() {
      track.started = true;
    },
  };
}

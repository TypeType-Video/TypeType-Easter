import { indices } from "../core/range";
import { createPaint } from "../duel/paint";
import { t } from "../i18n";

const W = 132;
const H = 18;
const FULL = 108;
const RED = { top: "#ff9aa2", body: "#f0384c", low: "#c01b30", foot: "#8a0f20" };
const WEAK = { top: "#ffe0b0", body: "#ff8a3a", low: "#e0501a", foot: "#9a2c0c" };
const STYLE = `
.gorge-life { position: fixed; left: 24px; top: 22px; width: min(396px, 46vw); image-rendering: pixelated; pointer-events: none; z-index: 21; opacity: 0; transition: opacity 0.6s; }
.gorge-life.on { opacity: 1; }
.gorge-tip { position: fixed; left: 50%; bottom: 56px; transform: translateX(-50%); text-align: center; pointer-events: none; z-index: 21; opacity: 0; transition: opacity 0.7s;
  font-family: "Pixelify Sans", monospace; color: #fff; text-shadow: 0 3px 0 #0c0a0f, 3px 0 0 #0c0a0f, -3px 0 0 #0c0a0f, 0 -3px 0 #0c0a0f; }
.gorge-tip.on { opacity: 1; }
.gorge-tip strong { display: block; font-size: 54px; line-height: 1.1; }
.gorge-tip span { display: flex; gap: 6px; justify-content: center; align-items: center; margin: 8px 0; }
.gorge-tip i { font: 700 20px / 34px ui-monospace, monospace; width: 36px; height: 36px; background: #f1ede2; color: #17191c; text-shadow: none; border: 3px solid #0c0a0f; box-shadow: inset 0 -5px 0 #a39f99; }
.gorge-tip em { font-style: normal; font-size: 20px; margin: 0 8px; }
.gorge-tip small { font-size: 22px; }`;
const TIP = `<strong>${t.dodge}</strong><span>${[...t.keys].map((key) => `<i>${key}</i>`).join("")}<em>${t.or}</em><i>←</i><i>↑</i><i>↓</i><i>→</i></span><small>${t.watchShape}</small>`;

export function createLifeBar() {
  const style = document.createElement("style");
  style.textContent = STYLE;
  document.head.append(style);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  canvas.className = "gorge-life";
  canvas.setAttribute("role", "img");
  const tip = document.createElement("div");
  tip.className = "gorge-tip";
  tip.setAttribute("role", "status");
  tip.innerHTML = TIP;
  document.body.append(canvas, tip);
  const g = canvas.getContext("2d");
  if (!g) throw new Error("no 2d canvas");
  const p = createPaint(g);
  const state = { ghost: 1, shown: 1, last: 1, hit: 9, key: "" };
  const frame = (): void => {
    g.clearRect(0, 0, W, H);
    p.rect(9, 2, 114, 14, "#0c0a0f");
    p.rect(10, 3, 112, 12, "#646f7b");
    p.rect(10, 3, 112, 1, "#f1f6fa");
    p.rect(10, 14, 112, 1, "#20252d");
    p.rect(11, 4, 110, 10, "#0c0a0f");
    p.rect(12, 5, FULL, 8, "#240a10");
    for (const k of indices(0, FULL / 4)) p.rect(12 + k * 4, 12, 1, 1, "#3d1018");
  };
  const blood = (n: number, ghost: number, weak: boolean, flash: boolean): void => {
    const ink = weak ? WEAK : RED;
    if (ghost > n) p.rect(12 + n, 5, ghost - n, 8, "#f6ece4");
    p.rect(12, 5, n, 8, flash ? "#ffffff" : ink.body);
    if (flash) return;
    p.rect(12, 5, n, 2, ink.top);
    p.rect(12, 10, n, 2, ink.low);
    p.rect(12, 12, n, 1, ink.foot);
    if (n > 2) p.rect(11 + n, 5, 1, 8, "#ffffff");
  };
  const caps = (weak: boolean): void => {
    for (const k of indices(1, 4)) p.rect(12 + (FULL / 4) * k, 4, 1, 10, "#0c0a0f");
    for (const x of [0, 120]) {
      p.rect(x, 0, 12, 18, "#0c0a0f");
      p.rect(x + 1, 1, 10, 16, "#929da8");
      p.rect(x + 1, 1, 10, 2, "#f1f6fa");
      p.rect(x + 2, 13, 9, 3, "#3c4550");
      p.rect(x + 4, 7, 4, 4, weak ? "#ffc23e" : "#20252d");
    }
  };
  return {
    show(on: boolean): void {
      canvas.classList.toggle("on", on);
      if (!on) tip.classList.remove("on");
    },
    hint(on: boolean): void {
      tip.classList.toggle("on", on);
    },
    draw(life: number, dt: number): void {
      state.hit = life < state.last - 0.05 ? 0 : state.hit + dt;
      state.last = life;
      state.shown += (life - state.shown) * (1 - Math.exp(-dt * 18));
      state.ghost = Math.max(life, state.ghost - dt * 0.55);
      const weak = life < 0.35;
      const n = Math.round(FULL * state.shown);
      const ghost = Math.round(FULL * state.ghost);
      const flash = state.hit < 0.56 && Math.floor(state.hit / 0.07) % 2 === 0;
      const key = `${n}/${ghost}/${flash}/${weak}`;
      if (key === state.key) return;
      state.key = key;
      canvas.setAttribute("aria-label", t.life(Math.round(life * 100)));
      frame();
      blood(n, ghost, weak, flash);
      caps(weak);
    },
    remove(): void {
      style.remove();
      canvas.remove();
      tip.remove();
    },
  };
}

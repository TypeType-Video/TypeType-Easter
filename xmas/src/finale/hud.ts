import { paintOnce } from "../core/paint-once";

const STYLE = `
.finale-hud { position: fixed; inset: 0; pointer-events: none; z-index: 21; font-family: "Pixelify Sans", monospace; color: #fff;
  text-shadow: 3px 3px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000; display: none; }
.finale-hud .corner { position: absolute; top: 4%; font-size: clamp(18px, 2.4vw, 34px); white-space: pre; }
.finale-hud .left { left: 3%; }
.finale-hud .right { right: 3%; text-align: right; }
.finale-hud .middle { position: absolute; left: 0; right: 0; top: 36%; text-align: center; font-size: clamp(40px, 8vw, 120px); }
.finale-hud .under { position: absolute; left: 0; right: 0; top: 56%; text-align: center; font-size: clamp(16px, 2.2vw, 30px); opacity: 0.9; }
.finale-hud .foot { position: absolute; left: 0; right: 0; bottom: 4%; text-align: center; font-size: clamp(13px, 1.5vw, 20px); opacity: 0.75; }`;

export type Hud = {
  show(on: boolean): void;
  set(parts: {
    left?: string;
    right?: string;
    middle?: string;
    under?: string;
    foot?: string;
  }): void;
};

export function createHud(): Hud {
  const style = document.createElement("style");
  style.textContent = STYLE;
  document.head.append(style);
  const root = document.createElement("div");
  root.className = "finale-hud";
  root.setAttribute("aria-live", "polite");
  const part = (name: string): HTMLDivElement => {
    const div = document.createElement("div");
    div.className = name;
    root.append(div);
    return div;
  };
  const nodes = {
    left: part("corner left"),
    right: part("corner right"),
    middle: part("middle"),
    under: part("under"),
    foot: part("foot"),
  };
  document.body.append(root);
  paintOnce(root);
  const shown = { left: "", right: "", middle: "", under: "", foot: "" };
  return {
    show(on) {
      root.style.display = on ? "block" : "none";
    },
    set(parts) {
      for (const key of ["left", "right", "middle", "under", "foot"] as const) {
        const text = parts[key] ?? "";
        if (shown[key] === text) continue;
        shown[key] = text;
        nodes[key].textContent = text;
      }
    },
  };
}

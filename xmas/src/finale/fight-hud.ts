import { t } from "../i18n";
import { pixelText, textWidth } from "./pixel-font";
import type { PixelLens } from "./pixel-lens";

const INK = "#010327";
const FILL = "#fdf3a9";
const GLOSS = "#f8bb6e";
const LAG = "#d8343c";
const EMPTY = "#2f1737";
const FRAME = "#e9f1fa";
const LAG_RATE = 0.45;

export type FightHud = {
  draw(dt: number, you: number, him: number, middle: string, time: number): void;
};

function bar(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  share: number,
  lag: number,
  fromRight: boolean,
): void {
  g.fillStyle = INK;
  g.fillRect(x - 2, y - 2, length + 4, 11);
  g.fillStyle = FRAME;
  g.fillRect(x - 1, y - 1, length + 2, 9);
  g.fillStyle = EMPTY;
  g.fillRect(x, y, length, 7);
  const span = (k: number, color: string, top: number, high: number): void => {
    const w = Math.round(length * Math.max(0, Math.min(1, k)));
    g.fillStyle = color;
    g.fillRect(fromRight ? x + length - w : x, y + top, w, high);
  };
  span(lag, LAG, 0, 7);
  span(share, GLOSS, 0, 7);
  span(share, FILL, 0, 4);
}

export function createFightHud(lens: PixelLens): FightHud {
  const shown = { you: 1, him: 1, key: "" };
  return {
    draw(dt, you, him, middle, time) {
      shown.you = Math.max(you, shown.you - dt * LAG_RATE);
      shown.him = Math.max(him, shown.him - dt * LAG_RATE);
      const blink = middle !== "" && Math.floor(time * 6) % 2 === 0;
      const key = [lens.low.x, lens.low.y, you, him, shown.you, shown.him, middle, blink].join();
      if (key === shown.key) return;
      shown.key = key;
      const g = lens.hud;
      const w = lens.low.x;
      g.clearRect(0, 0, w, lens.low.y);
      const length = Math.round(w * 0.38);
      const top = 10;
      bar(g, 12, top, length, you, shown.you, false);
      bar(g, w - 12 - length, top, length, him, shown.him, true);
      pixelText(g, t.fighterYou, 12, top + 12, 1, FRAME, INK);
      const chief = t.fighterChief;
      pixelText(g, chief, w - 12 - textWidth(g, chief, 1), top + 12, 1, FRAME, INK);
      pixelText(g, "∞", Math.round(w / 2 - textWidth(g, "∞", 2) / 2), top - 2, 2, FRAME, INK);
      if (middle !== "") {
        const scale = 4;
        pixelText(
          g,
          middle,
          Math.round(w / 2 - textWidth(g, middle, scale) / 2),
          Math.round(lens.low.y * 0.36),
          scale,
          blink ? FILL : GLOSS,
          INK,
        );
      }
      lens.hudChanged();
    },
  };
}

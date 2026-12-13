import { clamp01 } from "../core/ease";
import { SCALE } from "../finale/flat";
import { t } from "../i18n";
import { C, dashes, drawPill } from "./paint";
import { at, BULBS } from "./score";
import { strikeOf } from "./strike";
import { HP, type World } from "./world";

const ROW = 187;
const BUTTON = { x: 157, y: 198, w: 70, h: 15 } as const;

export function drawPanel(w: World): void {
  const { p, hp } = w;
  const strike = strikeOf(w);
  const bar = 48;
  p.rect(166, ROW, bar, 7, "#7a1020");
  p.rect(166, ROW, Math.round((bar * hp) / HP), 7, C.y);
  if (w.t > at(BULBS)) return;
  const lit = strike && !strike.hit;
  const ink = lit ? C.y : "#a4602a";
  const { x, y } = BUTTON;
  p.rect(x, y, BUTTON.w, BUTTON.h, ink);
  p.rect(x + 1, y + 1, BUTTON.w - 2, BUTTON.h - 2, C.k);
  if (lit && strike.age < 0.5 && Math.floor(w.t * 16) % 2)
    dashes(p, x - 3, y - 3, BUTTON.w + 6, BUTTON.h + 6, C.y);
  if (strike) drawPill(p, x + 9, y + 7, C.r);
  else p.line(x + 6, y + 10, x + 12, y + 4, ink, 2);
  const hurt = w.hits[3];
  if (!hurt || w.t < hurt.at + 0.3 || w.t > hurt.at + 2.6) return;
  const left = 1 - 0.92 * clamp01((w.t - hurt.at - 0.4) / 0.5);
  p.rect(142, 92, 100, 8, C.k);
  p.rect(143, 93, 98, 6, "#7a1020");
  p.rect(143, 93, Math.round(98 * left), 6, C.g);
}

function told({ t: now, heavy }: World): string {
  if (heavy === 0) return "";
  if (heavy < 0) return t.gravityFlips;
  if (now > at(13, 14) && now < at(16)) return t.jumpPlatforms;
  return t.jumpHold;
}

export function writePanel(w: World, hi: CanvasRenderingContext2D): void {
  const S = SCALE;
  const strike = strikeOf(w);
  hi.font = `${t.size(8) * S}px "Pixelify Sans", monospace`;
  hi.fillStyle = "#fff";
  hi.fillText(t.duelYou, 142 * S, (ROW + 6.5) * S);
  hi.fillText(`${w.hp} / ${HP}`, 220 * S, (ROW + 6.5) * S);
  if (w.t > at(BULBS)) return;
  hi.fillStyle = strike && !strike.hit ? C.y : "#a4602a";
  hi.font = `${t.size(9) * S}px "Pixelify Sans", monospace`;
  hi.fillText(t.duelStrike, 174 * S, 209 * S);
  hi.font = `${t.size(7) * S}px "Pixelify Sans", monospace`;
  hi.fillStyle = "#9aa0a8";
  if (strike && !strike.hit) hi.fillText(t.duelSpace, 236 * S, 208 * S);
  else if (w.t < at(2)) hi.fillText(t.duelMove, 236 * S, 208 * S);
  else hi.fillText(told(w), 236 * S, 208 * S);
}

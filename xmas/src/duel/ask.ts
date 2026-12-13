import { SCALE } from "../finale/flat";
import { t } from "../i18n";
import type { Box } from "./box";
import { C, dashes, drawPill } from "./paint";
import type { World } from "./world";

export type Answer = "yes" | "no";

export const ASK: Readonly<Box> = { x: 117, y: 120, w: 150, h: 56 };
const CELLS: Readonly<Record<Answer, Box>> = {
  yes: { x: 125, y: 136, w: 58, h: 24 },
  no: { x: 201, y: 136, w: 58, h: 24 },
};
const BOTH = ["yes", "no"] as const;
const DULL = "#a4602a";

export function under({ pill }: World): Answer | null {
  const inside = ({ x, y, w, h }: Box): boolean =>
    pill.x > x && pill.x < x + w && pill.y > y && pill.y < y + h;
  return BOTH.find((answer) => inside(CELLS[answer])) ?? null;
}

export function drawChoice({ p, pill }: World, over: Answer | null, time: number): void {
  for (const answer of BOTH) {
    const { x, y, w, h } = CELLS[answer];
    const lit = answer === over;
    p.rect(x, y, w, h, lit ? C.y : DULL);
    p.rect(x + 1, y + 1, w - 2, h - 2, C.k);
    if (lit && Math.floor(time * 5) % 2) dashes(p, x - 3, y - 3, w + 6, h + 6, C.y);
  }
  drawPill(p, pill.x, pill.y);
}

export function writeChoice(hi: CanvasRenderingContext2D, over: Answer | null): void {
  hi.textAlign = "center";
  hi.font = `${t.size(10) * SCALE}px "Pixelify Sans", monospace`;
  for (const answer of BOTH) {
    const { x, y, w } = CELLS[answer];
    hi.fillStyle = answer === over ? C.y : DULL;
    hi.fillText(t[answer], (x + w / 2) * SCALE, (y + 15.5) * SCALE);
  }
  hi.font = `${t.size(7) * SCALE}px "Pixelify Sans", monospace`;
  hi.fillStyle = "#9aa0a8";
  hi.fillText(t.choose, 192 * SCALE, 190 * SCALE);
  hi.textAlign = "left";
}

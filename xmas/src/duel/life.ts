import { SCALE, W } from "../finale/flat";
import { t } from "../i18n";
import { C } from "./paint";
import { HP, type World } from "./world";

const ROW = 187;
const FROM = 166;
const LONG = 48;
const NUMBER = 220;
export const ROOM = (W - FROM) / LONG;

export function drawLife({ p, hp, flat }: World): void {
  const long = Math.min(W - FROM, Math.round((LONG * hp) / HP));
  p.rect(FROM, ROW, LONG, 7, "#7a1020");
  p.rect(FROM, ROW, long, 7, C.y);
  flat.spill(ROW, hp >= HP * ROOM ? 7 : 0);
}

export function writeLife({ hp }: World, hi: CanvasRenderingContext2D): void {
  const base = (ROW + 6.5) * SCALE;
  hi.font = `${t.size(8) * SCALE}px "Pixelify Sans", monospace`;
  hi.fillStyle = "#fff";
  hi.fillText(t.duelYou, 142 * SCALE, base);
  if (FROM + (LONG * hp) / HP > NUMBER + 8) hi.fillStyle = "#000";
  hi.fillText(`${hp} / ${HP}`, NUMBER * SCALE, base);
}

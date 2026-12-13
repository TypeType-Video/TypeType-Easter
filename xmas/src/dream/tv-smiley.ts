import { indices } from "../core/range";
import { INK } from "./ink";

export const SMILEY = "😛";
export const SMILEY_WIDE = 1.34;

const DARK = "#1d1a24";
const CREAM = "#fff3d6";

export function drawSmiley(g: CanvasRenderingContext2D, size: number, rand: () => number): void {
  const r = size * 0.57;
  const at = -size * 0.33;
  const shaky = (by: number): number => (rand() - 0.5) * by;
  const round = (x: number, y: number, rx: number, ry: number, ink: string): void => {
    g.fillStyle = ink;
    g.beginPath();
    g.ellipse(x * r + shaky(3), at + y * r + shaky(3), rx * r, ry * r, shaky(0.1), 0, 7);
    g.fill();
  };
  g.rotate(0.16);
  for (const _ of indices(0, 3)) {
    g.globalAlpha = 0.62;
    round(0, 0, 1, 0.98, INK.yellow);
  }
  g.globalAlpha = 1;
  round(-0.36, -0.26, 0.13, 0.2, DARK);
  round(0.36, -0.26, 0.13, 0.2, DARK);
  round(0, 0.26, 0.56, 0.36, DARK);
  g.fillStyle = INK.yellow;
  g.fillRect(-0.62 * r, at - 0.14 * r, 1.24 * r, 0.34 * r);
  round(0.1, 0.6, 0.31, 0.4, INK.red);
  g.strokeStyle = CREAM;
  g.globalAlpha = 0.55;
  g.lineWidth = r * 0.06;
  g.beginPath();
  g.moveTo(0.08 * r, at + 0.42 * r);
  g.lineTo(0.1 * r, at + 0.7 * r);
  g.stroke();
  g.globalAlpha = 1;
}

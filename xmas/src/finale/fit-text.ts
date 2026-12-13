import { FACE } from "../i18n/face";

export function fitText(
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  style: { readonly weight: number | string; readonly px: number; readonly max: number },
): void {
  const face = (px: number): string => `${style.weight} ${px}px ${FACE}`;
  g.font = face(style.px);
  const wide = g.measureText(text).width;
  if (wide > style.max) g.font = face(Math.floor((style.px * style.max) / wide));
  g.fillText(text, x, y);
}

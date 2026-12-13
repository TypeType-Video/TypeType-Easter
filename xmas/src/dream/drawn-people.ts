import { INK, type Pt } from "./ink";
import type { Pen } from "./pen";

export function someone(
  p: Pen,
  x: number,
  h: number,
  ink: string,
  hair: string,
  skirt: boolean,
  arms = true,
): void {
  const foot = 0.82;
  const top = foot - h;
  const r = h * 0.17;
  const head = p.ring(x, top + r, r, r * 1.05, 12);
  p.fill(head, INK.skin, 0.04);
  p.line(head, INK.black, 0.022);
  p.line(
    [
      [x - r, top + r * 0.7],
      [x - r * 0.6, top - 0.01],
      [x, top - 0.04],
      [x + r * 0.7, top],
      [x + r, top + r * 0.8],
    ],
    hair,
    0.05,
  );
  for (const d of [-1, 1])
    p.line(
      [
        [x + d * r * 0.35, top + r * 0.85],
        [x + d * r * 0.36, top + r * 1.02],
      ],
      INK.black,
      0.026,
    );
  p.line(
    [
      [x - r * 0.42, top + r * 1.35],
      [x, top + r * 1.58],
      [x + r * 0.42, top + r * 1.33],
    ],
    INK.red,
    0.02,
  );
  const neck = top + r * 2;
  const hip = foot - h * 0.3;
  const b: Pt[] = skirt
    ? [
        [x - 0.05, neck],
        [x + 0.05, neck],
        [x + h * 0.2, hip],
        [x - h * 0.2, hip],
        [x - 0.05, neck],
      ]
    : [
        [x - h * 0.11, neck],
        [x + h * 0.11, neck],
        [x + h * 0.12, hip],
        [x - h * 0.12, hip],
        [x - h * 0.11, neck],
      ];
  p.fill(b, ink, 0.05, 0.9);
  p.line(b, ink, 0.032);
  for (const d of [-1, 1]) {
    p.line(
      [
        [x + d * h * 0.07, hip],
        [x + d * h * 0.08, foot],
        [x + d * h * 0.15, foot + 0.01],
      ],
      INK.black,
      0.028,
    );
    if (arms)
      p.line(
        [
          [x + d * h * 0.08, neck + 0.05],
          [x + d * h * 0.3, neck + h * 0.16],
        ],
        INK.skin,
        0.034,
      );
  }
}
export function family(p: Pen): void {
  someone(p, -0.58, 1.3, INK.blue, INK.brown, false);
  someone(p, -0.05, 1.18, INK.pink, INK.orange, true);
  someone(p, 0.36, 0.74, INK.green, INK.brown, false);
  someone(p, 0.72, 0.6, INK.purple, INK.yellow, true);
  p.line(
    [
      [-0.95, 0.86],
      [-0.3, 0.88],
      [0.4, 0.85],
      [0.95, 0.87],
    ],
    INK.lime,
    0.07,
  );
}

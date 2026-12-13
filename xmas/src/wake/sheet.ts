import { seeded } from "../core/random";
import { times } from "../core/range";
import { type Dab, LAMP, type Stroke } from "./plan";

const BRISTLES = 11;
const CLEAR = 0.2;
const random = seeded(7);

type Pen = OffscreenCanvasRenderingContext2D;

function penOf(canvas: OffscreenCanvas): Pen {
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("No 2d context to draw the room.");
  return pen;
}

function inkOnly(picture: ImageBitmap): OffscreenCanvas {
  const canvas = new OffscreenCanvas(picture.width, picture.height);
  const pen = penOf(canvas);
  pen.drawImage(picture, 0, 0);
  const image = pen.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;
  times(data.length / 4, (n) => {
    data[n * 4 + 3] = Math.max(0, Math.min(1, (0.7 - (data[n * 4 + 1] ?? 255) / 255) / 0.2)) * 255;
  });
  pen.putImageData(image, 0, 0);
  return canvas;
}

export function makeSheet(picture: ImageBitmap, wide: number, high: number) {
  const canvas = new OffscreenCanvas(wide, high);
  const pen = penOf(canvas);
  const scale = high / picture.height;
  const fitted = (source: ImageBitmap | OffscreenCanvas): CanvasPattern => {
    const pattern = pen.createPattern(source, "no-repeat");
    if (!pattern) throw new Error("No pattern to draw the room.");
    pattern.setTransform(
      new DOMMatrix([scale, 0, 0, scale, (wide - picture.width * scale) / 2, 0]),
    );
    return pattern;
  };
  const full = fitted(picture);
  const ink = fitted(inkOnly(picture));
  const x = (at: number): number => wide / 2 + at * high;
  const y = (at: number): number => high / 2 + at * high;
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, wide, high);

  const line = (a: Dab, b: Dab, aside: number, thick: number): void => {
    const [dx, dy] = [b.at[0] - a.at[0], b.at[1] - a.at[1]];
    const long = Math.hypot(dx, dy) || 1;
    const [ox, oy] = [(-dy / long) * aside, (dx / long) * aside];
    pen.lineWidth = thick * high;
    pen.beginPath();
    pen.moveTo(x(a.at[0] + ox), y(a.at[1] + oy));
    pen.lineTo(x(b.at[0] + ox), y(b.at[1] + oy));
    pen.stroke();
  };
  const chalk = (a: Dab, b: Dab): void => {
    pen.lineCap = "round";
    times(BRISTLES, (n) => {
      if (random() < 0.12) return;
      pen.globalAlpha = 0.55 + random() * 0.45;
      const aside = (n / (BRISTLES - 1) - 0.5) * a.wide;
      line(a, b, aside, (a.wide / BRISTLES) * (0.75 + random() * 0.7));
    });
    pen.globalAlpha = 1;
  };
  const keepTo = ({ inside, kind }: Stroke): void => {
    if (kind !== "pastel") return;
    pen.beginPath();
    for (const [n, [a, b]] of inside.entries()) {
      if (n === 0) pen.moveTo(x(a), y(b));
      else pen.lineTo(x(a), y(b));
    }
    pen.clip();
    pen.beginPath();
    pen.rect(0, 0, wide, high);
    pen.arc(x(LAMP[0]), y(LAMP[1]), CLEAR * high, 0, Math.PI * 2);
    pen.clip("evenodd");
  };

  return {
    canvas,
    x,
    y,
    draw(stroke: Stroke, a: Dab, b: Dab): void {
      pen.save();
      keepTo(stroke);
      if (stroke.kind === "lead") {
        pen.strokeStyle = "rgba(96,93,96,.5)";
        pen.lineCap = "round";
        line(a, b, 0, a.wide);
        line(a, b, (random() - 0.5) * 0.003, a.wide * 0.5);
      } else if (stroke.kind === "name") {
        pen.strokeStyle = ink;
        pen.lineCap = "butt";
        line(a, b, 0, Math.max(a.wide, b.wide));
      } else {
        pen.strokeStyle = full;
        chalk(a, b);
      }
      pen.restore();
    },
    settle(share: number): void {
      pen.save();
      pen.globalAlpha = share;
      pen.fillStyle = full;
      pen.fillRect(0, 0, wide, high);
      pen.restore();
    },
  };
}

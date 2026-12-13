const LONG = 0.34;
const THICK = 0.036;
const LEAN = -0.92;

export function drawCrayon(
  pen: OffscreenCanvasRenderingContext2D,
  high: number,
  [x, y]: readonly [number, number],
  colour: string,
  lift: number,
): void {
  const body = (shade: string): void => {
    pen.fillStyle = shade;
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.lineTo(0.05, -THICK / 2);
    pen.lineTo(LONG, -THICK / 2);
    pen.quadraticCurveTo(LONG + 0.012, 0, LONG, THICK / 2);
    pen.lineTo(0.05, THICK / 2);
    pen.closePath();
    pen.fill();
  };
  const place = (dx: number, dy: number): void => {
    pen.setTransform(high, 0, 0, high, x + dx * high, y + dy * high);
    pen.rotate(LEAN);
  };
  pen.save();
  place(0.012 + lift * 0.05, 0.016 + lift * 0.07);
  pen.globalAlpha = 0.16;
  body("#2b2633");
  pen.globalAlpha = 1;
  place(lift * 0.008, -lift * 0.03);
  body(colour);
  pen.fillStyle = "rgba(255,255,255,.3)";
  pen.fillRect(0.05, -THICK * 0.36, LONG - 0.06, THICK * 0.2);
  pen.fillStyle = "rgba(30,20,40,.16)";
  pen.fillRect(0.05, THICK * 0.14, LONG - 0.05, THICK * 0.36);
  pen.fillStyle = "#f3ead6";
  pen.fillRect(0.1, -THICK / 2 - 0.0015, 0.19, THICK + 0.003);
  pen.fillStyle = "rgba(60,45,40,.14)";
  pen.fillRect(0.1, THICK * 0.16, 0.19, THICK * 0.4);
  pen.fillStyle = colour;
  for (const at of [0.112, 0.272]) pen.fillRect(at, -THICK / 2 - 0.0015, 0.006, THICK + 0.003);
  pen.strokeStyle = "#3a3038";
  pen.lineWidth = 0.0026;
  pen.lineJoin = "round";
  pen.beginPath();
  pen.moveTo(0, 0);
  pen.lineTo(0.05, -THICK / 2);
  pen.lineTo(LONG, -THICK / 2);
  pen.quadraticCurveTo(LONG + 0.012, 0, LONG, THICK / 2);
  pen.lineTo(0.05, THICK / 2);
  pen.closePath();
  pen.stroke();
  pen.restore();
}

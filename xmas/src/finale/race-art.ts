import * as THREE from "three";
import { indices } from "../core/range";

export type Atlas = {
  readonly texture: THREE.CanvasTexture;
  readonly cols: number;
  readonly rows: number;
};

export function canvas(
  width: number,
  height: number,
  draw: (g: CanvasRenderingContext2D) => void,
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const g = c.getContext("2d");
  if (g) draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function repeat(t: THREE.Texture, x: number, y: number): THREE.Texture {
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(x, y);
  return t;
}

const state = { seed: 5 };
export function rnd(): number {
  state.seed = (state.seed * 16807) % 2147483647;
  return state.seed / 2147483647;
}

export function lino(x: number, y: number): THREE.Texture {
  return repeat(
    canvas(512, 512, (g) => {
      g.fillStyle = "#d8d5ca";
      g.fillRect(0, 0, 512, 512);
      for (const _ of indices(0, 5000)) {
        const v = rnd();
        g.fillStyle =
          v < 0.5
            ? "rgba(120,115,100,0.35)"
            : v < 0.8
              ? "rgba(255,255,250,0.5)"
              : "rgba(90,120,140,0.3)";
        g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 2, 1 + rnd() * 2);
      }
      for (const _ of indices(0, 40)) {
        g.strokeStyle = `rgba(60,55,50,${0.03 + rnd() * 0.05})`;
        g.lineWidth = 1 + rnd() * 3;
        const x0 = 140 + rnd() * 230;
        g.beginPath();
        g.moveTo(x0, rnd() * 512);
        g.lineTo(x0 + (rnd() - 0.5) * 20, rnd() * 512);
        g.stroke();
      }
    }),
    x,
    y,
  );
}

export function paint(color: string, x: number, y: number): THREE.Texture {
  return repeat(
    canvas(256, 256, (g) => {
      g.fillStyle = color;
      g.fillRect(0, 0, 256, 256);
      for (const _ of indices(0, 900)) {
        g.fillStyle = `rgba(${rnd() < 0.5 ? "0,0,0" : "255,255,255"},${rnd() * 0.035})`;
        g.beginPath();
        g.arc(rnd() * 256, rnd() * 256, 2 + rnd() * 10, 0, Math.PI * 2);
        g.fill();
      }
    }),
    x,
    y,
  );
}

export function panel(x: number, y: number): THREE.Texture {
  return repeat(
    canvas(256, 256, (g) => {
      g.fillStyle = "#eceae4";
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = "rgba(90,90,85,0.25)";
      for (const _ of indices(0, 1400)) g.fillRect(8 + rnd() * 240, 8 + rnd() * 240, 1.5, 1.5);
      g.strokeStyle = "#b5b3ac";
      g.lineWidth = 8;
      g.strokeRect(0, 0, 256, 256);
    }),
    x,
    y,
  );
}

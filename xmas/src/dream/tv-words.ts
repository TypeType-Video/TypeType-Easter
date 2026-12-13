import * as THREE from "three";
import { asset } from "../core/asset";
import { seeded } from "../core/random";
import { indices } from "../core/range";
import { INK } from "./ink";
import { tooth } from "./pen";
import { TURN } from "./tv-time";

const WIDE = 1152;
const HIGH = 1024;
const CREAM = "#fff3d6";
const NAME = "TypeType";
const INKS = [INK.red, INK.orange, INK.yellow, INK.lime, INK.sky, INK.blue, INK.purple, INK.pink];
const PACE = 0.1;
const PAGES = 2;
const LINES = [
  { text: "thx for using", size: 138, y: 620, at: 0, page: 0 },
  { text: "TypeType", size: 196, y: 850, at: 1.4, page: 0 },
  { text: "without u", size: 138, y: 560, at: TURN + 0.35, page: 1 },
  { text: "TypeType", size: 196, y: 760, at: TURN + 1.4, page: 1 },
  { text: "is nothing", size: 138, y: 930, at: TURN + 2.5, page: 1 },
] as const;

type Letter = {
  readonly x: number;
  readonly w: number;
  readonly y: number;
  readonly h: number;
  readonly at: number;
  readonly blank: boolean;
  readonly page: number;
};

export async function wallPen(): Promise<void> {
  const face = new FontFace("Wall PermanentMarker", `url(${asset("dream/PermanentMarker.ttf")})`);
  document.fonts.add(await face.load());
}

function sheet() {
  const c = document.createElement("canvas");
  c.width = WIDE;
  c.height = HIGH;
  return { c, g: c.getContext("2d") };
}

function wrote(g: CanvasRenderingContext2D, page: number): Letter[] {
  const out: Letter[] = [];
  const rand = seeded(12);
  for (const line of LINES.filter((l) => l.page === page)) {
    g.font = `${line.size}px "Wall PermanentMarker"`;
    g.textBaseline = "alphabetic";
    g.lineJoin = "round";
    const live = { x: (WIDE - g.measureText(line.text).width) / 2 };
    const word = line.text.indexOf(NAME);
    [...line.text].forEach((letter, i) => {
      const w = g.measureText(letter).width;
      const named = word >= 0 && i >= word && i < word + NAME.length;
      const ink = named ? (INKS[i - word] ?? CREAM) : CREAM;
      g.save();
      g.translate(live.x + w / 2, line.y + (rand() - 0.5) * line.size * 0.07);
      g.rotate((rand() - 0.5) * 0.09);
      g.fillStyle = ink;
      g.strokeStyle = ink;
      g.lineWidth = line.size / 34;
      for (const _ of indices(0, 3)) {
        g.globalAlpha = 0.62;
        g.fillText(letter, -w / 2 + (rand() - 0.5) * 3, (rand() - 0.5) * 3);
        g.strokeText(letter, -w / 2 + (rand() - 0.5) * 4, (rand() - 0.5) * 4);
      }
      g.restore();
      out.push({
        x: live.x,
        w,
        y: line.y - line.size * 0.92,
        h: line.size * 1.22,
        at: line.at + i * PACE,
        blank: letter === " ",
        page: line.page,
      });
      live.x += w;
    });
  }
  tooth(g, 0, 0, WIDE, HIGH, 0.4);
  return out;
}

export function makeWords() {
  const page = sheet();
  const fulls = Array.from(indices(0, PAGES), sheet);
  const letters = fulls.flatMap(({ g }, i) => (g ? wrote(g, i) : []));
  const texture = new THREE.CanvasTexture(page.c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.premultiplyAlpha = true;
  const live = { next: 0, page: 0 };
  return {
    texture,
    write(t: number): readonly [number, number] | null {
      const seen: { at: readonly [number, number] | null } = { at: null };
      for (const walk = { q: letters[live.next] }; walk.q && t > walk.q.at; ) {
        const { x, y, w, h, at, blank } = walk.q;
        const k = Math.min(1, (t - at) / PACE);
        const full = fulls[walk.q.page];
        if (walk.q.page !== live.page) page.g?.clearRect(0, 0, WIDE, HIGH);
        live.page = walk.q.page;
        const wide = Math.max(1, w * k);
        page.g?.clearRect(x, y, wide, h);
        if (full) page.g?.drawImage(full.c, x, y, wide, h, x, y, wide, h);
        texture.needsUpdate = true;
        const swing = Math.sin(t * 41) * 0.3 + 0.5;
        seen.at = blank ? null : [(x + wide) / WIDE, (y + h * swing) / HIGH];
        if (k < 1) break;
        live.next += 1;
        walk.q = letters[live.next];
      }
      return seen.at;
    },
  };
}

import * as THREE from "three";
import { asset } from "../core/asset";
import { seeded } from "../core/random";
import { indices } from "../core/range";
import { INK } from "./ink";
import { tooth } from "./pen";
import { drawSmiley, SMILEY, SMILEY_WIDE } from "./tv-smiley";
import { TURNS } from "./tv-time";

const WIDE = 1152;
const HIGH = 1024;
const CREAM = "#fff3d6";
const INKS = [INK.red, INK.orange, INK.yellow, INK.lime, INK.sky, INK.blue, INK.purple, INK.pink];
const PACE = 0.1;
const PAGES = 3;
const WIDEST = 1010;
const FACE = `"Wall PermanentMarker"`;
const LINES = [
  { text: "thx for using", size: 138, y: 620, at: 0, page: 0 },
  { text: "TypeType", size: 196, y: 850, at: 1.4, page: 0 },
  { text: "without u", size: 138, y: 560, at: TURNS[0] + 0.35, page: 1 },
  { text: "TypeType", size: 196, y: 760, at: TURNS[0] + 1.4, page: 1 },
  { text: "is nothing", size: 138, y: 930, at: TURNS[0] + 2.5, page: 1 },
  { text: "enjoy this season", size: 132, y: 560, at: TURNS[1] + 0.35, page: 2 },
  { text: "and the holidays", size: 168, y: 740, at: TURNS[1] + 1.9, page: 2 },
  { text: "(if u have any 😛)", size: 120, y: 915, at: TURNS[1] + 4.1, page: 2 },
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
    g.font = `${line.size}px ${FACE}`;
    const width = (text: string, high: number): number =>
      [...text].reduce(
        (sum, letter) =>
          sum + (letter === SMILEY ? high * SMILEY_WIDE : g.measureText(letter).width),
        0,
      );
    const size = line.size * Math.min(1, WIDEST / width(line.text, line.size));
    g.font = `${size}px ${FACE}`;
    g.textBaseline = "alphabetic";
    g.lineJoin = "round";
    const live = { x: (WIDE - width(line.text, size)) / 2 };
    const bright = line.size > 138;
    [...line.text].forEach((letter, i) => {
      const w = width(letter, size);
      const ink = bright ? (INKS[i % INKS.length] ?? CREAM) : CREAM;
      g.save();
      g.translate(live.x + w / 2, line.y + (rand() - 0.5) * size * 0.07);
      g.rotate((rand() - 0.5) * 0.09);
      g.fillStyle = ink;
      g.strokeStyle = ink;
      g.lineWidth = size / 34;
      if (letter === SMILEY) drawSmiley(g, size, rand);
      else
        for (const _ of indices(0, 3)) {
          g.globalAlpha = 0.62;
          g.fillText(letter, -w / 2 + (rand() - 0.5) * 3, (rand() - 0.5) * 3);
          g.strokeText(letter, -w / 2 + (rand() - 0.5) * 4, (rand() - 0.5) * 4);
        }
      g.restore();
      out.push({
        x: live.x,
        w,
        y: line.y - size * 0.92,
        h: size * 1.22,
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

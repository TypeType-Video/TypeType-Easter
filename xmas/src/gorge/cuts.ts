import * as THREE from "three";
import { forgetTexture } from "../core/forget";
import { indices } from "../core/range";
import { createPaint, type Paint } from "../duel/paint";
import { ink, PX, screen } from "./pixel";

function finer(src: Uint32Array, n: number): Uint32Array {
  const out = new Uint32Array(n * n * 4);
  const at = (x: number, y: number): number =>
    x < 0 || y < 0 || x >= n || y >= n ? 0 : (src[y * n + x] ?? 0);
  for (const y of indices(0, n))
    for (const x of indices(0, n)) {
      const e = at(x, y);
      const b = at(x, y - 1);
      const d = at(x - 1, y);
      const f = at(x + 1, y);
      const h = at(x, y + 1);
      const i = y * 2 * n * 2 + x * 2;
      const on = b !== h && d !== f;
      out[i] = on && d === b ? d : e;
      out[i + 1] = on && b === f ? f : e;
      out[i + n * 2] = on && d === h ? d : e;
      out[i + n * 2 + 1] = on && h === f ? f : e;
    }
  return out;
}
const TURNS = 16;
const frames = new Map<string, THREE.PlaneGeometry[]>();
function frame(size: number, n: number, px: number): THREE.PlaneGeometry {
  const key = `${size}/${px}`;
  const known = frames.get(key);
  if (known) return known[n] ?? new THREE.PlaneGeometry();
  const l = Array.from({ length: TURNS }, (_, i) => {
    const g = new THREE.PlaneGeometry(size * px, size * px);
    const u = g.getAttribute("uv");
    const x = i % 4;
    const y = 3 - Math.floor(i / 4);
    for (const k of indices(0, 4)) u.setXY(k, (x + u.getX(k)) / 4, (y + u.getY(k)) / 4);
    return g;
  });
  frames.set(key, l);
  return l[n] ?? new THREE.PlaneGeometry();
}
export type Cut = { size: number; px: number; material: THREE.ShaderMaterial };
const made: { readonly texture: THREE.Texture; readonly material: THREE.Material }[] = [];

export function freeCuts(): void {
  for (const { texture, material } of made) {
    forgetTexture(texture);
    material.dispose();
  }
  for (const list of frames.values()) for (const geometry of list) geometry.dispose();
  made.length = 0;
  frames.clear();
}

export function cut(
  size: number,
  draw: (p: Paint, c: number) => void,
  glows = false,
  px = PX,
): Cut {
  const one = document.createElement("canvas");
  one.width = one.height = size;
  const g = one.getContext("2d", { willReadFrequently: true });
  const all = screen(size * 4, size * 4);
  if (!g) throw new Error("no 2d canvas");
  draw(createPaint(g), size / 2);
  const src = finer(
    finer(new Uint32Array(g.getImageData(0, 0, size, size).data.buffer), size),
    size * 2,
  );
  const out = all.paint.g.createImageData(size * 4, size * 4);
  const to = new Uint32Array(out.data.buffer);
  const half = size / 2;
  const big = size * 4;
  for (const n of indices(0, TURNS)) {
    const a = (n / TURNS) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const ox = (n % 4) * size;
    const oy = Math.floor(n / 4) * size;
    for (const y of indices(0, size))
      for (const x of indices(0, size)) {
        const dx = x + 0.5 - half;
        const dy = y + 0.5 - half;
        const sx = Math.floor((dx * c - dy * s + half) * 4);
        const sy = Math.floor((dx * s + dy * c + half) * 4);
        if (sx < 0 || sy < 0 || sx >= big || sy >= big) continue;
        to[(oy + y) * big + ox + x] = src[sy * big + sx] ?? 0;
      }
  }
  all.paint.g.putImageData(out, 0, 0);
  all.texture.needsUpdate = true;
  const material = ink(all, glows);
  made.push({ texture: all.texture, material });
  return { size, px, material };
}
export function createCuts(max: number) {
  const group = new THREE.Group();
  const blank = new THREE.PlaneGeometry();
  const pool = Array.from({ length: max }, () => {
    const m = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(
      blank,
      new THREE.MeshBasicMaterial(),
    );
    m.visible = false;
    m.frustumCulled = false;
    group.add(m);
    return m;
  });
  const used = { n: 0 };
  return {
    group,
    begin(): void {
      for (const i of indices(0, used.n)) {
        const m = pool[i];
        if (m) m.visible = false;
      }
      used.n = 0;
    },
    put(c: Cut, x: number, y: number, z: number, angle: number): void {
      const m = pool[used.n];
      if (!m) return;
      used.n++;
      m.visible = true;
      m.geometry = frame(
        c.size,
        ((Math.round((angle / (Math.PI * 2)) * TURNS) % TURNS) + TURNS) % TURNS,
        c.px,
      );
      m.material = c.material;
      m.position.set(x, y, z);
    },
  };
}

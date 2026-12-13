import * as THREE from "three";
import { indices } from "../core/range";

const FLASHES = 3;
const FRAMES = 4;
const FLASH_LIFE = 0.14;
const CHIPS = 48;
const CHIP_LIFE = 0.35;
const STRAIGHT: readonly (readonly number[])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const SLANTED: readonly (readonly number[])[] = [
  [0.7, 0.7],
  [-0.7, 0.7],
  [0.7, -0.7],
  [-0.7, -0.7],
];

export type Sparks = {
  readonly group: THREE.Group;
  burst(at: THREE.Vector3, way: number, strength: number, guarded: boolean): void;
  update(step: number): void;
  reset(): void;
};

function starSheet(): THREE.CanvasTexture {
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = size * FRAMES;
  canvas.height = size;
  const g = canvas.getContext("2d");
  if (g) {
    for (const f of indices(0, FRAMES)) {
      const cx = f * size + size / 2;
      const reach = 6 + f * 3.5;
      const core = Math.max(1, 5 - f * 1.4);
      const ray = (dx: number, dy: number, length: number, color: string): void => {
        g.fillStyle = color;
        for (const s of indices(0, Math.round(length))) {
          const w = Math.max(1, Math.round((length - s) / 4));
          g.fillRect(Math.round(cx + dx * s - w / 2), Math.round(size / 2 + dy * s - w / 2), w, w);
        }
      };
      for (const [dx = 0, dy = 0] of STRAIGHT)
        ray(dx, dy, Math.min(15, reach), f > 1 ? "#f8bb6e" : "#fdf3a9");
      for (const [dx = 0, dy = 0] of SLANTED) ray(dx, dy, Math.min(11, reach * 0.6), "#f8bb6e");
      g.fillStyle = f > 2 ? "#f8bb6e" : "#ffffff";
      g.fillRect(Math.round(cx - core), Math.round(size / 2 - core), core * 2, core * 2);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.repeat.set(1 / FRAMES, 1);
  return texture;
}

export function createSparks(): Sparks {
  const group = new THREE.Group();
  const sheet = starSheet();
  const flashes = Array.from({ length: FLASHES }, () => {
    const map = sheet.clone();
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false, toneMapped: false }),
    );
    sprite.renderOrder = 11;
    sprite.visible = false;
    group.add(sprite);
    return { sprite, map, life: 0 };
  });
  const spots = new Float32Array(CHIPS * 3);
  const speeds = new Float32Array(CHIPS * 3);
  const lives = new Float32Array(CHIPS);
  const geometry = new THREE.BufferGeometry();
  const where = new THREE.BufferAttribute(spots, 3);
  where.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("position", where);
  geometry.setDrawRange(0, CHIPS);
  const chips = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      color: 0xfdf3a9,
      size: 2,
      sizeAttenuation: false,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  chips.frustumCulled = false;
  chips.renderOrder = 12;
  group.add(chips);
  const turn = { next: 0, chip: 0 };
  const hide = (i: number): void => {
    lives[i] = 0;
    spots[i * 3 + 1] = -999;
  };
  for (const i of indices(0, CHIPS)) hide(i);
  return {
    group,
    burst(at, way, strength, guarded) {
      const flash = flashes[turn.next % FLASHES];
      turn.next += 1;
      if (flash) {
        flash.life = FLASH_LIFE;
        flash.sprite.position.copy(at);
        flash.sprite.scale.setScalar(guarded ? 0.45 : 0.6 + 0.5 * strength);
        flash.sprite.visible = true;
        flash.map.offset.x = 0;
      }
      const count = guarded ? 6 : 10 + Math.round(10 * strength);
      for (const n of indices(0, count)) {
        const i = (turn.chip + n) % CHIPS;
        const a = (Math.random() - 0.5) * 2.4;
        const v = 2 + Math.random() * 3 * (0.5 + strength);
        spots[i * 3] = at.x;
        spots[i * 3 + 1] = at.y;
        spots[i * 3 + 2] = at.z;
        speeds[i * 3] = Math.cos(a) * v * way;
        speeds[i * 3 + 1] = Math.sin(a) * v + 1;
        speeds[i * 3 + 2] = (Math.random() - 0.5) * 1.5;
        lives[i] = CHIP_LIFE * (0.6 + 0.6 * Math.random());
      }
      turn.chip = (turn.chip + count) % CHIPS;
      where.needsUpdate = true;
    },
    update(step) {
      for (const f of flashes) {
        if (!f.sprite.visible) continue;
        f.life -= step;
        if (f.life <= 0) f.sprite.visible = false;
        else
          f.map.offset.x =
            Math.min(FRAMES - 1, Math.floor((1 - f.life / FLASH_LIFE) * FRAMES)) / FRAMES;
      }
      if (step <= 0) return;
      for (const i of indices(0, CHIPS)) {
        if ((lives[i] ?? 0) <= 0) continue;
        lives[i] = (lives[i] ?? 0) - step;
        if ((lives[i] ?? 0) <= 0) {
          hide(i);
          continue;
        }
        speeds[i * 3 + 1] = (speeds[i * 3 + 1] ?? 0) - 14 * step;
        for (const a of indices(0, 3))
          spots[i * 3 + a] = (spots[i * 3 + a] ?? 0) + (speeds[i * 3 + a] ?? 0) * step;
      }
      where.needsUpdate = true;
    },
    reset() {
      for (const f of flashes) f.sprite.visible = false;
      for (const i of indices(0, CHIPS)) hide(i);
      where.needsUpdate = true;
    },
  };
}

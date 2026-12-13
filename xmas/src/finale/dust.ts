import * as THREE from "three";

const LIFE = 1.6;

export type Dust = {
  readonly group: THREE.Group;
  puff(x: number, y: number, z: number, size: number, delay: number): void;
  update(dt: number): void;
  reset(): void;
};

function softTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const g = canvas.getContext("2d");
  if (g) {
    const soft = g.createRadialGradient(16, 16, 1, 16, 16, 16);
    soft.addColorStop(0, "rgba(255,255,255,0.9)");
    soft.addColorStop(0.5, "rgba(255,255,255,0.4)");
    soft.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = soft;
    g.fillRect(0, 0, 32, 32);
  }
  return new THREE.CanvasTexture(canvas);
}

export function createDust(color: number, count = 24): Dust {
  const group = new THREE.Group();
  const map = softTexture();
  const puffs = Array.from({ length: count }, (_, k) => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, opacity: 0 }),
    );
    sprite.visible = false;
    group.add(sprite);
    return { sprite, age: 0, size: 1, drift: Math.sin(k * 7.3) * 0.25, base: new THREE.Vector3() };
  });
  const state = { next: 0 };
  return {
    group,
    puff(x, y, z, size, delay) {
      const p = puffs[state.next];
      state.next = (state.next + 1) % count;
      if (!p) return;
      p.age = -delay;
      p.size = size;
      p.base.set(x, y, z);
      p.sprite.visible = true;
    },
    update(dt) {
      for (const p of puffs) {
        if (!p.sprite.visible) continue;
        p.age += dt;
        const k = Math.max(0, p.age / LIFE);
        if (k >= 1) {
          p.sprite.visible = false;
          continue;
        }
        const rise = 1 - (1 - k) * (1 - k);
        p.sprite.position.set(p.base.x + p.drift * rise, p.base.y + 1.1 * rise, p.base.z);
        p.sprite.scale.setScalar(p.size * (0.4 + 1.2 * rise));
        p.sprite.material.opacity = 0.55 * Math.min(1, k * 6) * (1 - k);
      }
    },
    reset() {
      for (const p of puffs) p.sprite.visible = false;
    },
  };
}

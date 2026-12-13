import * as THREE from "three";
import { MOUTH } from "./feast-size";
import { ramp } from "./glsl";
import type { Live } from "./mode";
import { LONG, Z0 } from "./tube-size";
import { W } from "./world";

const SHADOW = 2048;

export function createRig(scene: THREE.Scene, out: THREE.Vector3) {
  const hemi = new THREE.HemisphereLight(0xffffff, 0xffe2b8, 0);
  const sun = new THREE.DirectionalLight(0xfff0d2, 0);
  const glow = new THREE.PointLight(0xffb040, 0, 0, 1.4);
  const hand = new THREE.PointLight(0xffffff, 0, 7, 1.8);
  const box = sun.shadow.camera;
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW, SHADOW);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun, sun.target, glow, hand);
  hemi.position.set(0, 1, 0);
  Object.assign(box, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 });
  sun.color.set(0xffefd0);
  hemi.color.set(0xf4f9ff);
  hemi.groundColor.set(0xffdcae);
  glow.position.set(0, -50, 0);
  box.updateProjectionMatrix();
  return {
    sun,
    hand,
    shade(on: boolean): void {
      sun.shadow.intensity = on ? 1 : 0;
      sun.shadow.autoUpdate = on;
    },
    feast(): void {
      hemi.position.set(0, 1, 0);
      sun.position.set(3.5, 13, 2.5);
      sun.target.position.set(0, 0, 0);
      Object.assign(box, { left: -12.5, right: 12.5, top: 12.5, bottom: -12.5, near: 1, far: 24 });
      sun.color.set(0xffe0b0);
      hemi.color.set(0xffe9cc);
      hemi.groundColor.set(0xc98a5a);
      glow.position.set(0, 3.9, 0);
      glow.color.set(0xffc27a);
      box.updateProjectionMatrix();
    },
    end(): void {
      hemi.position.set(0, 1, 0);
      sun.position.set(1.6, 6, 1);
      sun.target.position.set(0, 1, 3.4);
      Object.assign(box, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 9 });
      sun.color.set(0xffffff);
      hemi.color.set(0xffffff);
      hemi.groundColor.set(0xdddddd);
      glow.position.set(0, 1.2, 2.6);
      glow.color.set(0xffb765);
      box.updateProjectionMatrix();
    },
    shine(live: Live, daylight: number, at: THREE.Vector3): void {
      if (live.mode === "feast") {
        hemi.intensity = 1.05;
        sun.intensity = 1.35;
        glow.intensity = 0;
        return;
      }
      if (live.mode === "tube" && live.s > 84) {
        hemi.position.set(0, -1, 0);
        hemi.intensity = 1.35;
        sun.intensity = 0;
        glow.position.set(out.x, out.y - 3.9, Z0 - LONG - MOUTH);
        glow.intensity = 22;
        return;
      }
      hemi.intensity = 2.05 * daylight;
      sun.intensity = 2.5 * daylight;
      glow.intensity = 0;
      const d = W.uSunDir.value;
      const cell = 34 / SHADOW;
      const x = Math.round(at.x / cell) * cell;
      const z = Math.round((at.z - 7) / cell) * cell;
      sun.target.position.set(x, 0, z);
      sun.position.set(x + d.x * 36, d.y * 36, z + d.z * 36);
    },
    wake(bright: number, emerge: number): void {
      hemi.intensity = 2.1 * bright;
      sun.intensity = 0.9 * bright;
      glow.intensity = ramp(0.35, 1, emerge) * 3.2;
    },
  };
}

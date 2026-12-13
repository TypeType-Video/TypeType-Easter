import * as THREE from "three";
import type { Moment } from "./moment";
import { BUBBLE, createWords } from "./words";

export function createBubble() {
  const words = createWords();
  const material = new THREE.MeshBasicMaterial({
    map: words.texture,
    transparent: true,
    depthTest: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(BUBBLE.w, BUBBLE.h), material);
  mesh.renderOrder = 8;
  return {
    mesh,
    draw({ bar, far, head }: Moment): void {
      const shown = words.say(bar);
      const size = Math.max(0.05, 0.0052 * far);
      mesh.visible = shown > 0;
      material.opacity = shown;
      mesh.scale.setScalar(size);
      mesh.position.set(head.x + 5.4 + (BUBBLE.w / 2) * size, head.y + 2.9, head.z + 1.5);
    },
  };
}

import * as THREE from "three";
import { createResolution, type Resolution } from "./resolution";

export type Stage = {
  readonly renderer: THREE.WebGLRenderer;
  readonly resolution: Resolution;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
};

export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.debug.checkShaderErrors = false;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  const resolution = createResolution(renderer, Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  canvas.addEventListener("webglcontextlost", (event) => {
    if (!canvas.isConnected) return;
    event.preventDefault();
    console.warn("The graphics context was lost; waiting for the browser to restore it.");
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    70,
    window.innerWidth / window.innerHeight,
    0.03,
    2000,
  );
  camera.rotation.order = "YXZ";
  scene.add(camera);
  return { renderer, resolution, scene, camera };
}

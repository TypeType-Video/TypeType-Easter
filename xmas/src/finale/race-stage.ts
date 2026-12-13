import * as THREE from "three";

export function raceStage(environment: THREE.Texture): {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
} {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xc9cdc4);
  scene.fog = new THREE.Fog(0xc9cdc4, 30, 140);
  const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 220);
  camera.rotation.order = "YXZ";
  scene.environment = environment;
  scene.environmentIntensity = 0.5;
  return { scene, camera };
}

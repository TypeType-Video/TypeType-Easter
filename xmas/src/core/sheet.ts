import * as THREE from "three";

export function sheetOf(material: THREE.Material): THREE.Scene {
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  sheet.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(sheet);
  return scene;
}

import * as THREE from "three";
import { materialOf } from "../core/material-of";
import { tauten } from "./mask";

export function dressSkin(node: THREE.Mesh): void {
  node.material = Array.isArray(node.material)
    ? node.material.map((m) => m.clone())
    : node.material.clone();
  node.castShadow = true;
  node.frustumCulled = false;
  const covered = node.geometry.getAttribute("color") !== undefined;
  if (/mask/.test(materialOf(node).name)) tauten(node.geometry);
  for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
    if (!(material instanceof THREE.MeshStandardMaterial)) continue;
    material.vertexColors = false;
    material.forceSinglePass = true;
    if (!material.transparent || /eyebrow|eyelash/i.test(material.name)) continue;
    material.transparent = false;
    material.depthWrite = true;
    material.alphaTest = covered ? 0 : 0.5;
  }
}

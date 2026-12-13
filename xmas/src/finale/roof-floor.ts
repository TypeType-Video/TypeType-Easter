import * as THREE from "three";
import { indices } from "../core/range";
import { toonGradient } from "./toon";

const PER_METRE = 32;
const PAD = { x: 0, z: 0.35, radius: 2.35 };

export type FloorArea = { x0: number; z0: number; width: number; depth: number };

function noise(i: number): number {
  const s = Math.sin(i * 91.7 + 17.3) * 43758.5453;
  return s - Math.floor(s);
}

function paintFloor(area: FloorArea): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(area.width * PER_METRE);
  canvas.height = Math.round(area.depth * PER_METRE);
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  const at = (x: number, z: number): [number, number] => [
    (x - area.x0) * PER_METRE,
    (z - area.z0) * PER_METRE,
  ];
  g.fillStyle = "#556a94";
  g.fillRect(0, 0, canvas.width, canvas.height);
  for (const k of indices(0, 900)) {
    g.fillStyle = noise(k) > 0.5 ? "#44577f" : "#5c78ad";
    g.fillRect(
      Math.floor(noise(k + 1) * canvas.width),
      Math.floor(noise(k + 2) * canvas.height),
      1,
      1,
    );
  }
  g.fillStyle = "#44577f";
  for (const x of indices(0, Math.ceil(area.width / 1.2)))
    g.fillRect(Math.round(x * 1.2 * PER_METRE), 0, 1, canvas.height);
  for (const z of indices(0, Math.ceil(area.depth / 1.2)))
    g.fillRect(0, Math.round(z * 1.2 * PER_METRE), canvas.width, 1);
  const [cx, cz] = at(PAD.x, PAD.z);
  const ring = (radius: number, color: string, width: number): void => {
    g.strokeStyle = color;
    g.lineWidth = width * PER_METRE;
    g.beginPath();
    g.arc(cx, cz, radius * PER_METRE, 0, Math.PI * 2);
    g.stroke();
  };
  ring(PAD.radius, "#f8bb6e", 0.14);
  ring(PAD.radius - 0.32, "#ae2b45", 0.34);
  g.fillStyle = "#a71d3b";
  g.fillRect(cx - 0.85 * PER_METRE, cz - 0.27 * PER_METRE, 1.7 * PER_METRE, 0.54 * PER_METRE);
  g.fillRect(cx - 0.27 * PER_METRE, cz - 0.85 * PER_METRE, 0.54 * PER_METRE, 1.7 * PER_METRE);
  for (const k of indices(0, 14)) {
    const [x, z] = at(area.x0 + noise(k * 5) * area.width, area.z0 + noise(k * 7) * area.depth);
    g.fillStyle = "#36334f";
    g.beginPath();
    g.ellipse(x, z, 3 + noise(k) * 9, 2 + noise(k + 3) * 4, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = "#33427f";
  g.lineWidth = 1;
  for (const k of indices(0, 10)) {
    const [x, z] = at(area.x0 + noise(k * 11) * area.width, area.z0 + noise(k * 13) * area.depth);
    g.beginPath();
    g.moveTo(x, z);
    for (const s of indices(1, 6))
      g.lineTo(x + s * 5 * (noise(k + s) - 0.3), z + s * 3 * (noise(k * s) - 0.5));
    g.stroke();
  }
  return canvas;
}

export function floorPicture(area: FloorArea, upright = false): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(paintFloor(area));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.flipY = upright;
  return texture;
}

export function createFloor(area: FloorArea): THREE.MeshToonMaterial {
  const material = new THREE.MeshToonMaterial({
    map: floorPicture(area),
    gradientMap: toonGradient(),
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uArea = { value: new THREE.Vector4(area.x0, area.z0, area.width, area.depth) };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 aHome;\nuniform vec4 uArea;")
      .replace(
        "#include <uv_vertex>",
        "#include <uv_vertex>\nvMapUv = (aHome.xz + position.xz - uArea.xy) / uArea.zw;",
      );
  };
  material.customProgramCacheKey = () => "roof-floor";
  return material;
}

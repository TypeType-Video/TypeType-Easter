import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { indices } from "../core/range";
import { bulbLight, hungBulb, LIGHTS } from "../traces/bulb";

export const STEEL = new THREE.MeshStandardMaterial({
  color: 0xb8c0c4,
  metalness: 0.8,
  roughness: 0.32,
});

export function tiles(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const g = canvas.getContext("2d");
  if (g) {
    g.fillStyle = "#9fb8ad";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#b7cdc3";
    for (const y of indices(0, 4))
      for (const x of indices(0, 4)) g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function theatreLamp(): THREE.Group {
  const lamp = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.12, 40), STEEL);
  lamp.add(body);
  const glow = new THREE.MeshBasicMaterial({ color: 0xfff6e8, toneMapped: false });
  const cell = new THREE.CircleGeometry(0.055, 20);
  for (const ring of indices(0, 3)) {
    const count = ring === 0 ? 1 : ring * 7;
    for (const i of indices(0, count)) {
      const a = (i / count) * Math.PI * 2;
      const c = new THREE.Mesh(cell, glow);
      c.rotation.x = Math.PI / 2;
      c.position.set(Math.cos(a) * ring * 0.13, -0.061, Math.sin(a) * ring * 0.13);
      lamp.add(c);
    }
  }
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.2, 12), STEEL);
  arm.position.set(0.2, 0.6, -0.1);
  arm.rotation.z = 0.35;
  lamp.add(arm);
  const light = new THREE.SpotLight(0xfff4e4, 60, 6, 0.55, 0.5, 1.6);
  light.position.set(0, -0.05, 0);
  light.target.position.set(0, -2, 0);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  lamp.add(light, light.target);
  return lamp;
}

export function drips(): THREE.Group {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.0, 8), STEEL);
  pole.position.y = 1.0;
  group.add(pole);
  const bag = new THREE.MeshPhysicalMaterial({
    color: 0xe8f0f0,
    transparent: true,
    opacity: 0.55,
    roughness: 0.15,
    clearcoat: 1,
  });
  for (const side of [-1, 1]) {
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 6, 16, Math.PI), STEEL);
    hook.position.set(side * 0.09, 1.98, 0);
    group.add(hook);
    const pouch = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.2, 0.04, 3, 0.02), bag);
    pouch.position.set(side * 0.12, 1.84, 0);
    group.add(pouch);
    const line = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.12, 1.72, 0),
          new THREE.Vector3(side * 0.2, 1.3, 0.2),
          new THREE.Vector3(0.4, 1.0, 0.9),
        ]),
        24,
        0.004,
        5,
      ),
      bag,
    );
    group.add(line);
  }
  const bulb = hungBulb(LIGHTS.pink, 0.16, bulbLight(LIGHTS.pink, 0.8));
  bulb.position.set(-0.11, 1.5, 0.06);
  group.add(bulb);
  return group;
}

export function drapes(): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(1.1, 1.8, 40, 60);
  geometry.rotateX(-Math.PI / 2);
  const p = geometry.getAttribute("position");
  for (const i of indices(0, p.count)) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const over = Math.max(0, Math.abs(x) - 0.28);
    const body = Math.exp(-((x / 0.24) ** 2)) * (0.12 + 0.05 * Math.exp(-(((z + 0.3) / 0.3) ** 2)));
    p.setY(i, body - over * 1.6 + 0.012 * Math.sin(z * 9 + x * 5) * (0.5 + over * 4));
    p.setX(i, x - Math.sign(x) * over * 0.7);
  }
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color: 0x2f6a58, roughness: 0.95, side: THREE.DoubleSide }),
  );
  mesh.position.set(0, 0.92, 1.25);
  mesh.receiveShadow = true;
  return mesh;
}

export function surgeryTray(): THREE.Group {
  const tray = new THREE.Group();
  const plate = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.02, 0.28, 2, 0.008), STEEL);
  tray.add(plate);
  for (const i of indices(0, 6)) {
    const tool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, 0.16 + (i % 3) * 0.03, 6),
      STEEL,
    );
    tool.rotation.z = Math.PI / 2;
    tool.rotation.y = (i - 2.5) * 0.08;
    tool.position.set(0, 0.016, (i - 2.5) * 0.04);
    tray.add(tool);
  }
  return tray;
}

import * as THREE from "three";

export const LIGHTS = { yellow: 0xffd21f, blue: 0x4aa8ff, pink: 0xff6fae, red: 0xff4a3d } as const;

const GLASS = new THREE.SphereGeometry(0.02, 18, 14).scale(1, 1.5, 1);
const SOCKET = new THREE.CylinderGeometry(0.011, 0.013, 0.026, 12);
const DARK = new THREE.MeshStandardMaterial({ color: 0x14351f, roughness: 0.6 });
const HALO = 128;

export function halo(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = HALO;
  const g = canvas.getContext("2d");
  if (g) {
    const glow = g.createRadialGradient(HALO / 2, HALO / 2, 0, HALO / 2, HALO / 2, HALO / 2);
    glow.addColorStop(0, "rgba(255,255,255,0.55)");
    glow.addColorStop(0.18, "rgba(255,255,255,0.2)");
    glow.addColorStop(0.5, "rgba(255,255,255,0.05)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, HALO, HALO);
  }
  return new THREE.CanvasTexture(canvas);
}

export function bulbLight(color: number, power: number): THREE.PointLight {
  const light = new THREE.PointLight(color, power, 3.2, 1.8);
  light.position.y = -0.06;
  return light;
}

export function hungBulb(color: number, wire: number, light: THREE.Light | null): THREE.Group {
  const group = new THREE.Group();
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, wire, 5), DARK);
  const socket = new THREE.Mesh(SOCKET, DARK);
  const glass = new THREE.Mesh(GLASS, new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: halo(),
      color,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  cord.position.y = wire / 2 + 0.05;
  socket.position.y = 0.038;
  glow.scale.setScalar(0.42);
  group.add(cord, socket, glass, glow);
  if (light) group.add(light);
  return group;
}

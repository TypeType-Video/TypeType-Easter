import * as THREE from "three";

const FROM = 700;
const TO = 905;
const EDGE = 26;
const FAILING = 18;

const WARM = new THREE.Color(0xfff3e0);
const ALARM = new THREE.Color(0xff4a30);
const DEAD = new THREE.Color(0.05, 0.05, 0.06);
const RED = new THREE.Color(1.7, 0.24, 0.16);

export function darkAt(z: number): number {
  const into = THREE.MathUtils.smoothstep(-z, FROM - EDGE, FROM + EDGE);
  return into * (1 - THREE.MathUtils.smoothstep(-z, TO - EDGE, TO + EDGE));
}

export function neonIn(k: number, z: number, player: number, time: number): THREE.Color | null {
  if (-z < FROM || -z > TO) return null;
  const away = player - z;
  if (away > 60) return null;
  if (away > 60 - FAILING && Math.sin(time * 41 + k * 2.3) > -0.2) return null;
  return k % 3 === 0 ? RED : DEAD;
}

export function dimLamps(
  dark: number,
  sky: THREE.HemisphereLight,
  sun: THREE.DirectionalLight,
  near: readonly THREE.PointLight[],
): void {
  sky.intensity = 0.75 - 0.6 * dark;
  sun.intensity = 0.9 - 0.82 * dark;
  for (const light of near) light.color.lerpColors(WARM, ALARM, dark);
}

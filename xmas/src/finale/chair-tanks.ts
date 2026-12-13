import * as THREE from "three";
import { range } from "../core/range";
import { t } from "../i18n";
import { fuse, lathe, pad, rod } from "./chair-parts";
import { fitText } from "./fit-text";
import { canvas } from "./race-art";

const RADIUS = 0.074;
const APART = 0.088;
const HEIGHT = 0.37;
const FRONT = 0.13;
const LONG = 0.52;
export const MOUTH = { x: APART, y: HEIGHT, z: FRONT + LONG + 0.115 } as const;

export type TankSkins = { readonly metal: THREE.Material; readonly foam: THREE.Material };

function label(color: number): THREE.Texture {
  const texture = canvas(256, 512, (g) => {
    g.fillStyle = `#${new THREE.Color(color).getHexString()}`;
    g.fillRect(0, 0, 256, 512);
    g.fillStyle = "#f1efe8";
    g.fillRect(0, 0, 256, 96);
    g.fillStyle = "#20242a";
    g.fillRect(0, 96, 256, 8);
    g.save();
    g.translate(128, 300);
    g.rotate(Math.PI / 2);
    g.fillStyle = "#f1efe8";
    g.fillRect(-120, -62, 240, 124);
    g.fillStyle = "#1d2a24";
    g.font = "700 74px sans-serif";
    g.textAlign = "center";
    g.fillText("O₂", -62, 26);
    fitText(g, t.oxygen[0], 46, -8, { weight: 700, px: 25, max: 120 });
    fitText(g, t.oxygen[1], 46, 18, { weight: 500, px: 17, max: 120 });
    g.restore();
    g.strokeStyle = "rgba(0,0,0,0.22)";
    for (const k of range(0, 26)) {
      const x = (k * 97) % 256;
      const y = 110 + ((k * 151) % 390);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 8 + ((k * 13) % 20), y + ((k * 7) % 9) - 4);
      g.stroke();
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

export function tankParts(color: number, skins: TankSkins): THREE.Object3D[] {
  const shell = new THREE.MeshStandardMaterial({
    map: label(color),
    roughness: 0.32,
    metalness: 0.25,
  });
  const body = (x: number): THREE.BufferGeometry => {
    const g = lathe(
      [
        [0.001, 0],
        [0.03, 0.002],
        [0.056, 0.014],
        [0.07, 0.036],
        [RADIUS, 0.06],
        [RADIUS, LONG - 0.07],
        [0.068, LONG - 0.035],
        [0.048, LONG - 0.01],
        [0.026, LONG],
        [0.022, LONG + 0.012],
      ],
      26,
    );
    const uv = g.getAttribute("uv");
    for (const i of range(0, uv.count))
      uv.setXY(i, 2 * uv.getX(i), g.getAttribute("position").getZ(i) / LONG);
    return g.translate(x, HEIGHT, FRONT);
  };
  const bell = (x: number): THREE.BufferGeometry =>
    lathe(
      [
        [0.016, 0],
        [0.02, 0.014],
        [0.015, 0.026],
        [0.026, 0.044],
        [0.041, 0.072],
        [0.05, 0.1],
        [0.046, 0.1],
        [0.035, 0.07],
        [0.02, 0.042],
        [0.008, 0.03],
      ],
      20,
    ).translate(x, HEIGHT, FRONT + LONG + 0.012);
  const strap = (x: number, z: number): THREE.BufferGeometry =>
    new THREE.CylinderGeometry(RADIUS + 0.004, RADIUS + 0.004, 0.026, 26, 1, true)
      .rotateX(Math.PI / 2)
      .translate(x, HEIGHT, z);
  const pair = [-APART, APART];
  const steel = fuse([
    ...pair.map(bell),
    ...pair.flatMap((x) => [strap(x, FRONT + 0.11), strap(x, FRONT + 0.4)]),
    pad(0.2, 0.02, 0.026, [0, HEIGHT + RADIUS, FRONT + 0.11]),
    pad(0.2, 0.02, 0.026, [0, HEIGHT + RADIUS, FRONT + 0.4]),
    rod([-APART, HEIGHT + 0.03, FRONT + LONG], [0, HEIGHT + 0.06, FRONT + LONG], 0.006),
    rod([APART, HEIGHT + 0.03, FRONT + LONG], [0, HEIGHT + 0.06, FRONT + LONG], 0.006),
    rod([0, HEIGHT + 0.04, FRONT + LONG], [0, HEIGHT + 0.1, FRONT + LONG], 0.013, 12),
    rod(
      [0, HEIGHT + 0.11, FRONT + LONG - 0.012],
      [0, HEIGHT + 0.11, FRONT + LONG + 0.018],
      0.026,
      18,
    ),
  ]);
  const made = [new THREE.Mesh(fuse(pair.map(body)), shell), new THREE.Mesh(steel, skins.metal)];
  for (const mesh of made) mesh.castShadow = true;
  return made;
}

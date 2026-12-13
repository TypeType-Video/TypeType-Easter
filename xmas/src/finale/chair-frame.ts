import * as THREE from "three";
import { fuse, pad, rod, sling, tube } from "./chair-parts";

export const SEAT = 0.5;
const WIDE = 0.225;

export type FrameSkins = {
  readonly paint: THREE.Material;
  readonly metal: THREE.Material;
  readonly cloth: THREE.Material;
  readonly foam: THREE.Material;
};

function side(s: number): { paint: THREE.BufferGeometry[]; metal: THREE.BufferGeometry[] } {
  const x = s * WIDE;
  const arm = s * (WIDE + 0.02);
  return {
    paint: [
      tube(
        [
          [x, 0.27, 0.23],
          [x, 0.95, 0.26],
          [x, 0.96, 0.39],
        ],
        0.0125,
      ),
      tube(
        [
          [x, 0.29, 0.235],
          [x, 0.27, -0.27],
          [x, SEAT - 0.02, -0.28],
        ],
        0.0125,
      ),
      tube(
        [
          [x, SEAT - 0.02, 0.24],
          [x, SEAT - 0.02, -0.27],
          [x * 0.92, 0.38, -0.38],
          [x * 0.8, 0.07, -0.66],
        ],
        0.0125,
      ),
      tube(
        [
          [arm, SEAT - 0.02, 0.19],
          [arm, 0.71, 0.18],
          [arm, 0.71, -0.14],
          [arm, SEAT - 0.02, -0.18],
        ],
        0.0105,
      ),
      pad(0.005, 0.17, 0.29, [arm, 0.595, 0.015]),
    ],
    metal: [
      rod([x, 0.29, -0.25], [x, 0.13, -0.27], 0.015, 12),
      pad(0.006, 0.1, 0.035, [x - 0.026, 0.1, -0.285]),
      pad(0.006, 0.1, 0.035, [x + 0.026, 0.1, -0.285]),
      pad(0.058, 0.012, 0.04, [x, 0.145, -0.28]),
      rod([s * 0.25, BOLT[0], BOLT[1]], [s * 0.32, BOLT[0], BOLT[1]], 0.011, 10),
      pad(0.03, 0.05, 0.04, [x, 0.3, 0.12]),
      tube(
        [
          [x + s * 0.02, SEAT - 0.04, -0.13],
          [x + s * 0.055, SEAT - 0.03, -0.15],
          [x + s * 0.06, SEAT + 0.09, -0.2],
        ],
        0.0065,
      ),
      rod([x + s * 0.02, SEAT - 0.05, -0.13], [x + s * 0.09, SEAT - 0.05, -0.145], 0.008),
      pad(0.14, 0.012, 0.18, [s * 0.155, 0.045, -0.71], 0.22),
    ],
  };
}

const BOLT = [0.3, 0.12] as const;

export function frameParts(skins: FrameSkins): THREE.Mesh[] {
  const sides = [side(-1), side(1)];
  const paint = [
    ...sides.flatMap((s) => s.paint),
    rod([-WIDE, 0.28, -0.11], [WIDE, SEAT - 0.03, -0.11], 0.011, 8),
    rod([WIDE, 0.28, -0.135], [-WIDE, SEAT - 0.03, -0.135], 0.011, 8),
  ];
  const metal = [
    ...sides.flatMap((s) => s.metal),
    rod([0, 0.375, -0.09], [0, 0.375, -0.155], 0.012, 10),
  ];
  const back = sling(0.45, 0.43, 0.014, 0, 0)
    .rotateX(-Math.PI / 2 + 0.06)
    .translate(0, 0.735, 0.245);
  const at = back.getAttribute("position");
  for (const i of Array.from({ length: at.count }, (_, k) => k))
    at.setZ(i, at.getZ(i) + 0.035 * (1 - (at.getX(i) / WIDE) ** 2));
  back.computeVertexNormals();
  const cloth = [
    sling(0.45, 0.42, 0.012, 0.03).translate(0, SEAT, 0),
    back,
    pad(0.3, 0.15, 0.02, [0, 0.68, 0.3], 0.06),
  ];
  const foam = [
    pad(0.41, 0.055, 0.4, [0, SEAT + 0.018, -0.005]),
    ...[-1, 1].flatMap((s) => [
      pad(0.05, 0.028, 0.27, [s * (WIDE + 0.02), 0.732, 0.02]),
      rod([s * WIDE, 0.96, 0.31], [s * WIDE, 0.96, 0.43], 0.019, 12),
      rod(
        [s * (WIDE + 0.06), SEAT + 0.06, -0.188],
        [s * (WIDE + 0.06), SEAT + 0.11, -0.208],
        0.011,
      ),
    ]),
  ];
  return (
    [
      [paint, skins.paint],
      [metal, skins.metal],
      [cloth, skins.cloth],
      [foam, skins.foam],
    ] as const
  ).map(([parts, skin]) => {
    const mesh = new THREE.Mesh(fuse(parts), skin);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  });
}

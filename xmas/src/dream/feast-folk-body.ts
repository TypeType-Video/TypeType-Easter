import * as THREE from "three";
import { indices } from "../core/range";
import { carveHead, carveMouth } from "./feast-folk-head";
import type { Guest } from "./feast-folk-seats";
import { ARM, snowBody, snowFore, snowHead, snowUpper } from "./feast-folk-snow";
import { along, ball, lathe } from "./feast-shapes";
import type { V } from "./feast-size";
import { type Pile, pile } from "./pile";

function carveTorso({ knit, trim }: Guest): Pile {
  const p = pile();
  const flat: V = [1, 1, 0.68];
  p.add(
    lathe(
      [
        [0, -26],
        [17, -26],
        [19, -8],
        [19.4, 8],
        [18.6, 20],
        [15, 28],
        [8, 33],
        [5.4, 34],
        [0, 34],
      ],
      44,
    ),
    knit,
    [0, 0, 0],
    undefined,
    flat,
  );
  for (const [y, r] of [
    [6, 19.5],
    [12, 19.3],
  ] as const)
    p.add(
      new THREE.TorusGeometry(r, 0.9, 8, 48),
      trim,
      [0, y, 0],
      [Math.PI / 2, 0, 0],
      [1, 0.69, 1],
    );
  for (const i of indices(0, 7)) {
    const x = (i - 3) * 4.6;
    const z = 13.4 * Math.sqrt(1 - (x / 19.6) ** 2);
    p.add(new THREE.OctahedronGeometry(1.7), trim, [x, 9, z], [0, x * 0.05, 0], [1, 1.2, 0.4]);
  }
  p.add(new THREE.TorusGeometry(6, 1.9, 10, 26), trim, [0, 33, 0], [Math.PI / 2, 0, 0]);
  return p;
}

function carveUpper({ knit }: Guest): Pile {
  const p = pile();
  ball(p, knit, 7, [0, 0, 0]);
  p.tube(knit, 5.7, ARM, [0, -ARM / 2, 0], undefined, 6.7, 22);
  return p;
}

function carveFore({ knit, trim, skin }: Guest, hand: -1 | 1): Pile {
  const p = pile();
  ball(p, knit, 5.8, [0, 0, 0]);
  p.tube(knit, 4.3, 17, [0, -8.5, 0], undefined, 5.6, 22);
  p.tube(trim, 4.9, 3.4, [0, -17, 0], undefined, 4.9, 22);
  p.tube(skin, 3.1, 5, [0, -19.5, 0], undefined, 3.2, 16);
  ball(p, skin, 5, [0, -24.4, 0], [0.98, 1.1, 0.56]);
  for (const i of indices(0, 4)) {
    const x = (i - 1.5) * 2.2;
    const R = i === 0 || i === 3 ? 3.9 : 4.4;
    const pts = [0, 0.5, 1, 1.5, 2].map(
      (f): V => [x, -27.6 - R * Math.sin(f), R - R * Math.cos(f) - 0.2],
    );
    const end = pts[4];
    p.add(along(pts, 1.28, 12, 10), skin, [0, 0, 0]);
    if (end) ball(p, skin, 1.28, end);
  }
  const thumb: V[] = [
    [hand * 3.6, -21.6, 0.6],
    [hand * 5.4, -23.4, 3.2],
    [hand * 4.4, -25.6, 6.4],
  ];
  p.add(along(thumb, 1.45, 10, 10), skin, [0, 0, 0]);
  ball(p, skin, 1.45, [hand * 4.4, -25.6, 6.4]);
  return p;
}

const ORANGE = "#f8a01c";

function carveJuice(): Pile {
  const p = pile();
  p.tube(ORANGE, 3.95, 8.6, [0, 4.3, 0], undefined, 4.65, 28);
  ball(p, "#ffc24a", 4.4, [0, 8.5, 0], [1, 0.07, 1]);
  return p;
}

function carveGlass(): Pile {
  const p = pile();
  p.tube("#dfe9f4", 3.7, 1.2, [0, -6.4, 0], undefined, 3.8, 28);
  p.tube("#b9c6d8", 3.2, 8.4, [0, -1.6, 0], undefined, 3.9, 28);
  for (const a of [0.5, 2.1])
    p.tube("#f4f8ff", 0.28, 7, [Math.sin(a) * 4.5, -1.2, Math.cos(a) * 4.5]);
  p.add(
    lathe(
      [
        [4.5, 2.7],
        [4.75, 6],
        [4.5, 6.3],
        [4.2, 6],
        [4.1, 2.7],
      ],
      28,
    ),
    "#dfe9f4",
    [0, 0, 0],
  );
  return p;
}

function carveBiscuit(): Pile {
  const p = pile();
  p.tube("#d9964a", 4.6, 1.6, [0, 0, 0], [Math.PI / 2, 0, 0], 4.6, 26);
  for (const i of indices(0, 6))
    ball(
      p,
      i % 2 ? "#6b3420" : "#e8413c",
      0.8,
      [Math.sin(i * 1.05) * 2.7, Math.cos(i * 1.05) * 2.7, 0.9],
      [1, 1, 0.6],
    );
  return p;
}

export function carveGuest(guest: Guest): readonly Pile[] {
  const snow = guest.hat === "tall";
  const upper = (): Pile => (snow ? snowUpper() : carveUpper(guest));
  const fore = (hand: -1 | 1): Pile => (snow ? snowFore(guest, hand) : carveFore(guest, hand));
  return [
    snow ? snowBody(guest) : carveTorso(guest),
    snow ? snowHead(guest) : carveHead(guest),
    carveMouth(),
    upper(),
    fore(1),
    upper(),
    fore(-1),
    ...(guest.role === "eat" ? [carveBiscuit()] : [carveGlass(), carveJuice()]),
  ];
}

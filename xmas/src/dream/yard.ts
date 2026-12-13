import * as THREE from "three";
import { range } from "../core/range";
import { brickWall, type Post, straight } from "./bricks";
import { LOWER } from "./pool-size";
import { YARD } from "./tube-size";
import { dropApples } from "./yard-apples";
import { sowFlowers } from "./yard-flowers";
import { PIVOT, ZC } from "./yard-size";
import { R, raiseSky } from "./yard-sky";
import { plantOrchard } from "./yard-trees";
import { createTurn } from "./yard-turn";

const NEAR = 10.8;

function wallIn(doorX: number, group: THREE.Group): THREE.Group {
  const Y = LOWER.y;
  const gate = new THREE.Group();
  const wx = doorX - 0.2;
  for (const e of [-1, 1])
    gate.add(straight(wx, ZC + e * 0.555, wx, ZC + e * (YARD + 0.2), [-1, 0], 2.7, 0.3, Y));
  gate.add(straight(wx, ZC - 0.58, wx, ZC + 0.58, [-1, 0], 2.7, 0.3, Y, 0, 2.16));
  const bend = (from: number, to: number): THREE.Mesh =>
    brickWall(
      range(from, to + 1).map((i): Post => {
        const a = -Math.PI / 2 + (i / 80) * Math.PI;
        const f = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
        return {
          at: new THREE.Vector3(doorX - 0.2 - Math.cos(a) * YARD, Y, ZC + Math.sin(a) * YARD),
          up: new THREE.Vector3(0, 1, 0),
          face: f,
          h: 2.1,
        };
      }),
      0.4,
    );
  gate.add(bend(0, 31), bend(49, 80));
  group.add(gate, bend(31, 49));
  return gate;
}

export function makeField(doorX: number) {
  const uWide = { value: NEAR };
  const group = new THREE.Group();
  group.rotation.x = Math.PI;
  group.position.set(0, 2 * PIVOT, 2 * ZC);
  const { dome, uSky } = raiseSky(doorX, group, uWide);
  group.add(sowFlowers(doorX, uWide));
  const gate = wallIn(doorX, group);
  const turn = createTurn(doorX);
  const { solids, trees } = plantOrchard(doorX, group);
  const apples = dropApples(doorX, group, trees);
  return {
    group,
    turn,
    solids,
    update(dt: number): void {
      uSky.value += dt * (1 + 16 * turn.rush());
    },
    ripen(dt: number, inside: boolean): number {
      return apples(dt, inside ? turn.here : null);
    },
    widen(wide: boolean): void {
      gate.visible = wide;
      uWide.value = wide ? R : NEAR;
      dome.scale.z = wide ? 1 : (NEAR * 2) / R;
    },
  };
}

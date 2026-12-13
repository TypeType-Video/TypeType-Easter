import * as THREE from "three";
import { seeded } from "../core/random";
import { ramp } from "./glsl";
import { pick } from "./pick";
import { pile } from "./pile";
import { LOWER } from "./pool-size";
import { TREES, ZC } from "./yard-size";
import { sunned } from "./yard-trees";

const FALLERS = [4, 0, 0, 0, 1, 2, 6, 7];
const R = 0.18;
const PULL = 7.5;
const GROW = 1.1;
const REST = 2.6;
const FADE = 0.5;
const NEAR = 2.4;

type Apple = {
  readonly body: THREE.Group;
  readonly at: THREE.Vector3;
  readonly v: THREE.Vector3;
  tree: number;
  age: number;
  wait: number;
  rest: number;
  flat: number;
};

function ripe(): THREE.Group {
  const apple = pile()
    .add(new THREE.SphereGeometry(R, 16, 12), "#ef3b34", [0, 0, 0], undefined, [1, 0.92, 1])
    .tube("#6b4423", 0.014, 0.1, [0, R * 1.1, 0], [0, 0, 0.3], undefined, 6)
    .ball("#82cf58", 0.06, [0.07, R * 1.2, 0], [1, 0.35, 0.6]);
  return sunned(apple.drawn({ pen: 0.045, wob: 0.015, line: 0.014, night: 0.4 }));
}

export function dropApples(doorX: number, group: THREE.Group, trees: readonly THREE.Object3D[]) {
  const rand = seeded(1666);
  const model = ripe();
  const hang = (apple: Apple, tree: number, toward?: THREE.Vector3): void => {
    const [far, side, size] = pick(TREES, tree);
    const x = doorX - 0.4 - far;
    const z = ZC + side;
    const turn = tree === 0 ? 0.1 + rand() * 0.9 : rand() * 6.283;
    const a = toward ? Math.atan2(toward.z - z, toward.x - x) : turn;
    const out = (toward ? 1.15 : 0.8 + rand() * 0.75) * size;
    apple.tree = tree;
    apple.at.set(x + Math.cos(a) * out, LOWER.y + 2 * size, z + Math.sin(a) * out);
    apple.v.set(0, 0, 0);
    Object.assign(apple, { age: 0, rest: 0, flat: 0 });
  };
  const apples = FALLERS.map((tree, i): Apple => {
    const body = model.clone();
    const apple: Apple = {
      body,
      at: new THREE.Vector3(),
      v: new THREE.Vector3(),
      tree,
      age: 0,
      wait: 0.5 + i * 0.6,
      rest: 0,
      flat: 0,
    };
    group.add(body);
    hang(apple, tree);
    return apple;
  });
  const newton = { tree: -1 };

  function land(apple: Apple): number {
    const hit = -apple.v.y;
    apple.at.y = LOWER.y + R;
    apple.flat = Math.min(1, hit * 0.16);
    apple.v.y = hit > 1 ? hit * 0.42 : 0;
    if (hit > 3) {
      const a = rand() * 6.283;
      apple.v.x = Math.cos(a) * 0.7;
      apple.v.z = Math.sin(a) * 0.7;
    }
    return hit;
  }

  function fall(apple: Apple, dt: number): number {
    apple.v.y -= PULL * dt;
    apple.at.addScaledVector(apple.v, dt);
    const hit = apple.at.y < LOWER.y + R ? land(apple) : 0;
    if (apple.v.y === 0) {
      apple.v.multiplyScalar(Math.exp(-2.2 * dt));
      apple.rest += dt;
    }
    apple.body.rotation.z -= (apple.v.x / R) * dt;
    apple.body.rotation.x += (apple.v.z / R) * dt;
    return hit;
  }

  return (dt: number, walker: THREE.Vector3 | null): number => {
    const under = walker
      ? trees.findIndex((t) => Math.hypot(t.position.x - walker.x, t.position.z - walker.z) < NEAR)
      : -1;
    const first = apples[0];
    if (walker && first && under >= 0 && under !== newton.tree) {
      hang(first, under, walker);
      first.age = first.wait + GROW - 0.35;
    }
    newton.tree = under;
    const loud = { value: 0 };
    for (const apple of apples) {
      apple.age += dt;
      apple.flat *= Math.exp(-9 * dt);
      const loose = apple.age > apple.wait + GROW;
      if (loose) {
        const hit = fall(apple, dt);
        if (walker && hit > 1)
          loud.value = Math.max(loud.value, hit / (6 + 3 * apple.at.distanceTo(walker)));
      } else
        apple.body.rotation.set(Math.sin(apple.age * 7) * 0.12, 0, Math.cos(apple.age * 6) * 0.12);
      if (apple.rest > REST + FADE) {
        apple.wait = 0.4 + rand() * 2.4;
        hang(apple, apple.tree);
      }
      const size = ramp(0, 0.7, apple.age) * (1 - ramp(REST, REST + FADE, apple.rest));
      const { flat } = apple;
      apple.body.visible = size > 0.01;
      apple.body.scale.set(
        size * (1 + flat * 0.3),
        size * (1 - flat * 0.4),
        size * (1 + flat * 0.3),
      );
      apple.body.position.copy(apple.at);
    }
    return loud.value;
  };
}

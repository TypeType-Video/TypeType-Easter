import * as THREE from "three";
import { channelsOf, createEdgePoints } from "./edge-points";
import { indices } from "./range";
import type { Work } from "./slices";

const REST = 4000;
const CORNERS = 3;

export function* splitEdges(
  source: THREE.BufferGeometry,
  longest: number,
  depth: number,
): Work<THREE.BufferGeometry> {
  const { index } = source;
  const vertices = source.getAttribute("position").count;
  const channels = channelsOf(source);
  const points = createEdgePoints(channels, vertices);
  const limit = longest * longest;
  const stack: number[] = [];
  const faces: number[] = [];
  const cut = (a: number, b: number, c: number, left: number): void => {
    const ab = points.apart(a, b);
    const bc = points.apart(b, c);
    const ac = points.apart(a, c);
    if (left === 0 || (ab <= limit && bc <= limit && ac <= limit)) {
      faces.push(a, b, c);
      return;
    }
    const less = left - 1;
    if (ab >= bc && ab >= ac) {
      const m = points.middle(a, b);
      stack.push(less, c, b, m, less, c, m, a);
    } else if (bc >= ac) {
      const m = points.middle(b, c);
      stack.push(less, a, c, m, less, m, b, a);
    } else {
      const m = points.middle(a, c);
      stack.push(less, c, b, m, less, m, b, a);
    }
  };
  const at = (k: number): number => points.corner(index ? index.getX(k) : k);
  const clock = { since: 0 };
  for (const face of indices(0, (index?.count ?? vertices) / CORNERS)) {
    const k = face * CORNERS;
    cut(at(k), at(k + 1), at(k + 2), depth);
    while (stack.length > 0) {
      clock.since += 1;
      if (clock.since % REST === 0) yield;
      cut(stack.pop() ?? 0, stack.pop() ?? 0, stack.pop() ?? 0, stack.pop() ?? 0);
    }
  }
  const result = new THREE.BufferGeometry();
  for (const channel of channels) {
    yield;
    result.setAttribute(
      channel.name,
      new THREE.BufferAttribute(points.channel(channel), channel.from.itemSize),
    );
  }
  result.setIndex(new THREE.BufferAttribute(new Uint32Array(faces), 1));
  return result;
}

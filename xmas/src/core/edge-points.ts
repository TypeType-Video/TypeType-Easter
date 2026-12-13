import * as THREE from "three";
import { indices } from "./range";

const WIDE = 2 ** 26;
const FIRST = 1024;

export type Channel = {
  readonly name: string;
  readonly from: THREE.BufferAttribute;
  readonly at: number;
};

export type EdgePoints = {
  corner(vertex: number): number;
  middle(a: number, b: number): number;
  apart(a: number, b: number): number;
  channel(channel: Channel): Float32Array<ArrayBuffer>;
};

export function channelsOf(geometry: THREE.BufferGeometry): Channel[] {
  const live = { stride: 0 };
  return ["position", "normal", "color", "uv", "uv1"].flatMap((name) => {
    const from = geometry.getAttribute(name);
    if (!(from instanceof THREE.BufferAttribute)) return [];
    const at = live.stride;
    live.stride += from.itemSize;
    return [{ name, from, at }];
  });
}

export function createEdgePoints(channels: readonly Channel[], vertices: number): EdgePoints {
  const stride = channels.reduce((sum, { from }) => sum + from.itemSize, 0);
  const live = { data: new Float64Array(FIRST * stride), count: 0 };
  const seen = new Int32Array(vertices).fill(-1);
  const corners = new Map<string, number>();
  const middles = new Map<number, number>();
  const room = (): number => {
    if ((live.count + 1) * stride > live.data.length) {
      const wider = new Float64Array(live.data.length * 2);
      wider.set(live.data);
      live.data = wider;
    }
    return live.count * stride;
  };
  const join = (vertex: number): number => {
    const at = room();
    for (const { from, at: start } of channels)
      for (const i of indices(0, from.itemSize))
        live.data[at + start + i] = from.getComponent(vertex, i);
    const key = live.data.subarray(at, at + stride).join();
    const known = corners.get(key);
    if (known !== undefined) return known;
    corners.set(key, live.count);
    live.count += 1;
    return live.count - 1;
  };
  return {
    corner(vertex) {
      const known = seen[vertex] ?? -1;
      if (known >= 0) return known;
      const id = join(vertex);
      seen[vertex] = id;
      return id;
    },
    middle(a, b) {
      const key = Math.min(a, b) * WIDE + Math.max(a, b);
      const known = middles.get(key);
      if (known !== undefined) return known;
      const at = room();
      const { data, count } = live;
      for (const i of indices(0, stride)) {
        const from = data[a * stride + i] ?? 0;
        data[at + i] = from + ((data[b * stride + i] ?? 0) - from) * 0.5;
      }
      middles.set(key, count);
      live.count += 1;
      return count;
    },
    apart(a, b) {
      const { data } = live;
      const x = (data[a * stride] ?? 0) - (data[b * stride] ?? 0);
      const y = (data[a * stride + 1] ?? 0) - (data[b * stride + 1] ?? 0);
      const z = (data[a * stride + 2] ?? 0) - (data[b * stride + 2] ?? 0);
      return x * x + y * y + z * z;
    },
    channel({ from, at }) {
      const size = from.itemSize;
      const values = new Float32Array(live.count * size);
      for (const id of indices(0, live.count))
        for (const i of indices(0, size))
          values[id * size + i] = live.data[id * stride + at + i] ?? 0;
      return values;
    },
  };
}

import * as THREE from "three";
import { clamp, smoothstep } from "../core/ease";
import { range } from "../core/range";
import { paintHead } from "./face";
import type { Gesture } from "./gesture";
import { createGullet } from "./gullet";
import { HEAD, mouthLine } from "./head-size";
import { gapeAt } from "./lamp-pose";
import type { Moment } from "./moment";
import { moodOf } from "./mood";
import { air, card, PX, screen } from "./pixel";

const BULBS = range(0, 8);

function lit({ bar, t, heart, thump }: Moment): number {
  const flicker = bar < 8.05 && Math.sin(t * 70) <= 0 ? 0.15 : 1;
  return smoothstep(7.86, 7.9, bar) * flicker * (1 - heart * (1 - Math.min(1, thump * 1.5)));
}

function bare({ bar, t }: Moment): number {
  return (1 - smoothstep(6.7, 7.84, bar)) * smoothstep(0, 0.02, t);
}

export function createHead() {
  const group = new THREE.Group();
  const face = screen(HEAD.w, HEAD.h);
  const head = card(face, true);
  const gullet = createGullet();
  const halo = new THREE.MeshBasicMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(3.4, 14), halo);
  group.add(gullet.group, head.mesh, disc);
  const bulbs = (m: Moment, plain: number, work: readonly Gesture[]): readonly number[] =>
    BULBS.map((i) => {
      const arm = i === 1 ? work[0] : i === 6 ? work[1] : undefined;
      if (arm && (arm.item?.model === "ball" || arm.since < 0.25)) return -1;
      const sung = m.voice[0] * 1.1 - Math.abs(i - 3.5) * 0.14;
      return Math.max(plain, sung, 0.2) * (m.heart > 0.5 ? m.thump : 1);
    });
  const light = (m: Moment, plain: number, on: number): void => {
    const { x, y, z } = m.head;
    air.uLampAt.value.set(x, y, z + 2);
    air.uLamp.value
      .set(1, 0.92, 0.76)
      .multiplyScalar((plain * 1.6 + 0.85 * on) * (1 + 0.25 * m.beat));
    const dim = 0.5 * (1 - 0.82 * m.heart) + 0.45 * m.thump * m.heart;
    air.uAir.value.set(dim, dim * 0.9, dim * 0.86);
  };
  return {
    group,
    draw(m: Moment, look: THREE.Vector3, work: readonly Gesture[], seen: boolean): void {
      const { x, y, z } = m.head;
      const on = lit(m);
      const plain = bare(m);
      const gape = gapeAt(m.t);
      const straight = smoothstep(9, 4, m.far) > 0.3;
      const yaw = straight ? 0 : clamp(Math.round((look.x - x) * 0.45), -2, 2);
      const pitch = straight ? 0 : clamp(Math.round((look.y - y) * 0.4), -1, 1);
      const gaze = { x: clamp((look.x - x) * 0.35, -1, 1), y: clamp((y - look.y) * 0.5, -1, 1) };
      if (seen) paintHead(face, moodOf(m, 0, gaze), yaw, pitch, bulbs(m, plain, work), gape);
      head.mesh.position.set(x, y - (HEAD.h / 2 - HEAD.cy) * PX, z);
      head.mesh.visible = seen;
      head.tint.setScalar(0.1 + 0.92 * Math.max(on, 0.25 * (1 - m.heart)));
      disc.visible = plain > 0.01;
      disc.position.set(x, y, z + 0.2);
      halo.color.setRGB(3.2, 2.7, 2).multiplyScalar(plain);
      gullet.group.visible = gape > 0.02 || m.far < 0.2;
      gullet.group.position.set(x, y - (HEAD.h / 2 - HEAD.cy + mouthLine(gape)) * PX, z - 0.12);
      gullet.group.scale.set(0.45 + 0.55 * gape, 0.3 + 0.7 * gape, 1);
      gullet.draw(m.t, m.far);
      light(m, plain, on);
    },
  };
}

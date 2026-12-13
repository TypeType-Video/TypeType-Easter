import * as THREE from "three";
import { smoothstep } from "../core/ease";
import type { Lens } from "./lens";
import type { Moment } from "./moment";
import type { Player } from "./player";
import type { Throat } from "./throat";

const FOV = 76;

export function createView(throat: Throat, { look }: Lens) {
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 260);
  const eye = { x: 0, y: 0, roll: 0, shake: 0 };
  const sun = new THREE.Vector3();
  const daylight = new THREE.Vector3(0.94, 1.02, 1.05);
  const passing = (): number =>
    Math.max(...throat.u.uBlast.value.map((b) => b.w * Math.exp(-(((b.x - 2) / 7) ** 2))));
  const place = (m: Moment, me: Player, arrive: number): void => {
    const { t, inside, after } = m;
    const free = 1 - inside;
    const leaving = after > 0 ? 0.14 * Math.exp(-after * 1.6) + 0.02 : 0;
    const shake = eye.shake * 0.16 + arrive * 0.05 + leaving + inside * 0.012;
    const w = t * 47;
    camera.position.set(
      eye.x * free + Math.sin(w) * shake,
      eye.y * free + Math.sin(w * 1.31 + 1) * shake,
      0,
    );
    camera.rotation.set(
      -eye.y * 0.012 + me.vy * 0.008 + Math.sin(w * 0.9) * shake * 0.16 + Math.sin(t * 0.7) * 0.008,
      eye.x * 0.016 + Math.sin(w * 1.17) * shake * 0.16,
      eye.roll + Math.sin(t * 0.43) * 0.05 * free + Math.max(0, after) * 0.5,
    );
    const thrown = after > 0 ? 30 * Math.exp(-after * 1.2) : 0;
    camera.aspect = innerWidth / innerHeight;
    camera.fov =
      (FOV + 3.4 * m.beat + 7 * arrive + thrown + 8 * inside) * (camera.aspect < 1.3 ? 1.12 : 1);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  const grade = (m: Moment, me: Player, arrive: number): void => {
    const { after, head } = m;
    sun.set(head.x, head.y, -m.far).project(camera);
    look.uSun.value.set(sun.x * 0.5 + 0.5, sun.y * 0.5 + 0.5);
    const beam = (0.2 + 0.45 * m.flare[0] * smoothstep(8, 40, m.far)) * (1 - m.heart);
    look.uShafts.value = after < 0 ? beam * (1 - m.inside) : 0.5;
    look.uRush.value = 0.5 + 0.7 * m.beat + 2 * arrive + (after > 0 ? 3 : 0);
    const faint = Math.max(0, 0.55 - me.life) / 0.55;
    look.uHurt.value = Math.max(me.hurt * me.hurt, faint * (0.45 + 0.35 * m.beat));
    look.uTime.value = m.t % 10;
    look.uWhite.value = after > 0 ? Math.max(Math.exp(-after * 9), smoothstep(1.5, 2.5, after)) : 0;
    look.uTone.value.set(1, 1, 1).lerp(daylight, m.white);
  };
  return {
    camera,
    jolt(): void {
      eye.shake = 1;
    },
    draw(m: Moment, me: Player, dt: number): void {
      const follow = 1 - Math.exp(-dt * 14);
      const arrive = passing();
      eye.x += (me.x - eye.x) * follow;
      eye.y += (me.y - eye.y) * follow;
      eye.roll += (-me.vx * 0.028 - eye.roll) * (1 - Math.exp(-dt * 8));
      eye.shake *= Math.exp(-dt * 5);
      place(m, me, arrive);
      grade(m, me, arrive);
    },
  };
}

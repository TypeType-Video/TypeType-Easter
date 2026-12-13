import * as THREE from "three";
import { smoothstep } from "../core/ease";
import { type Cast, loadCast } from "./bloc-cast";
import { anaesthesiaMask } from "./bloc-mask";
import { type BlocRoom, createBlocRoom, EYE } from "./bloc-room";
import { type Dialog, LINES } from "./dialog";
import type { ScreenLook } from "./screen";

export type Bloc = {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  start(): void;
  look(dx: number, dy: number): void;
  update(dt: number, look: ScreenLook): boolean;
};

const WAKE = {
  me: 1.4,
  panic: 3.2,
  ane: 3.5,
  blame: 5.9,
  sur: 6.2,
  mask: 7.9,
  close: 9.2,
  done: 13.4,
};
export const ASLEEP = WAKE.done - WAKE.close;
const YAW = 1.15;
const GAZE = -0.34;
const DRAWN: [keyof typeof WAKE, number, number][] = [
  ["ane", 0, 0.42],
  ["blame", -0.55, -0.05],
  ["mask", 0, 0.3],
];

export async function createBloc(dialog: Dialog): Promise<Bloc> {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fb8ad);
  const room: BlocRoom = createBlocRoom();
  scene.add(room.group);
  const cast: Cast = await loadCast(scene);
  const mask = anaesthesiaMask();
  scene.add(mask);
  const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.03, 30);
  camera.position.copy(EYE);
  const supine = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().lookAt(
      EYE,
      EYE.clone().add(new THREE.Vector3(0, 1, 0)),
      new THREE.Vector3(0, 0, -1),
    ),
  );
  const head = { yaw: 0, pitch: 0 };
  const drawn = { yaw: 0, pitch: GAZE };
  const turn = new THREE.Euler(0, 0, 0, "YXZ");
  const turning = new THREE.Quaternion();
  const state = { time: 0, masked: false };
  const said = new Set<string>();
  const held = new THREE.Vector3();
  const over = new THREE.Vector3();
  const face = new THREE.Vector3(EYE.x, EYE.y + 0.05, EYE.z);
  return {
    scene,
    camera,
    start() {
      state.time = 0;
      state.masked = false;
      said.clear();
      head.yaw = 0;
      head.pitch = 0;
      drawn.yaw = 0;
      drawn.pitch = GAZE;
    },
    look(dx, dy) {
      head.yaw = Math.max(-YAW, Math.min(YAW, head.yaw - dx));
      head.pitch = Math.max(-0.9, Math.min(0.9, head.pitch - dy));
    },
    update(dt, look) {
      state.time += dt;
      for (const [line, beat] of [
        ["me", "me"],
        ["ane", "ane"],
        ["sur", "sur"],
      ] as const) {
        if (state.time >= WAKE[beat] && !said.has(line)) {
          said.add(line);
          void dialog.say(LINES[line]);
        }
      }
      const panic = smoothstep(0, 1, (state.time - WAKE.panic) / 1.4);
      const blame = smoothstep(0, 1, (state.time - WAKE.blame) / 0.9);
      cast.pose(state.time, panic, blame);
      room.update(state.time, 72 + 50 * panic);
      const down = smoothstep(0, 1, (state.time - WAKE.mask) / (WAKE.close - WAKE.mask));
      cast.hands("nurse", room.tray.position);
      room.tray.position.y -= 0.03;
      room.tray.rotation.y = cast.people.nurse.root.rotation.y;
      cast.hands("anesthetist", held);
      over.copy(held).lerp(face, down);
      mask.position.copy(over);
      mask.lookAt(face.x, face.y + 1, face.z - 0.4 * (1 - down));
      mask.rotateX(Math.PI);
      const closed = state.time >= WAKE.close;
      const start = !state.masked && closed;
      if (start) {
        state.masked = true;
        dialog.hide();
      }
      const live: { goal: [number, number] } = { goal: [0, GAZE] };
      for (const [beat, yaw, pitch] of DRAWN)
        if (state.time >= WAKE[beat]) live.goal = [yaw, pitch];
      const pull = 1 - Math.exp(-dt * 1.6);
      drawn.yaw += (live.goal[0] - drawn.yaw) * pull;
      drawn.pitch += (live.goal[1] - drawn.pitch) * pull;
      const yaw = Math.max(-YAW, Math.min(YAW, drawn.yaw + head.yaw));
      const pitch = Math.max(-1.0, Math.min(0.6, drawn.pitch + head.pitch));
      turn.set(
        pitch + 0.02 * Math.sin(state.time * 0.9),
        yaw + 0.03 * Math.sin(state.time * 0.37),
        0,
      );
      camera.quaternion.copy(supine).multiply(turning.setFromEuler(turn));
      const waking = smoothstep(0, 1, state.time / 2.6);
      const talk = smoothstep(0, 1, (state.time - WAKE.me) / 2) * (1 - down);
      const after = smoothstep(0, 1, (state.time - WAKE.close) / (WAKE.done - WAKE.close));
      look.flash = 1 - waking;
      look.blur = 46 * (1 - waking) + 18 - 8 * talk + 40 * down + 30 * after;
      look.glare = (3.2 - 1.6 * waking) * (1 - 0.7 * after);
      look.double = 14 * (1 - talk) + 10 * down + 26 * after;
      look.mist = down * (0.4 + 0.3 * Math.sin(state.time * 2.2) ** 2) * (1 - after);
      look.vignette = 0.45 + 0.5 * after;
      look.saturation = 0.85 + 0.5 * after;
      look.red = 0.3 * down + 0.7 * after;
      look.swirl = 2.2 * after * after;
      look.hue = 0.04 * after * Math.sin(state.time * 0.8);
      look.zoom = 1 + 0.9 * after * after;
      look.kaleido = 0.45 * after * after;
      return start;
    },
  };
}

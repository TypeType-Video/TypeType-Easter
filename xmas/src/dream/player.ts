import * as THREE from "three";
import { indices } from "../core/range";

const KEYS: Record<string, "f" | "b" | "l" | "r" | "run"> = {
  KeyW: "f",
  ArrowUp: "f",
  KeyZ: "f",
  KeyS: "b",
  ArrowDown: "b",
  KeyA: "l",
  ArrowLeft: "l",
  KeyQ: "l",
  KeyD: "r",
  ArrowRight: "r",
  ShiftLeft: "run",
  ShiftRight: "run",
};
const EYE = 1.62;
export type Player = ReturnType<typeof createPlayer>;

export function createPlayer() {
  const held = { f: false, b: false, l: false, r: false, run: false };
  const self = {
    held,
    pos: new THREE.Vector3(),
    yaw: 0,
    pitch: 0,
    basis: new THREE.Quaternion(),
    vf: 0,
    vs: 0,
    phase: 0,
    bob: 0,
    sway: 0,
    hold: false,
    tap: false,
    speed: 1,
    grip: 7,
    float: 0,
    dx: 0,
    dy: 0,
    aim: { x: 0, y: 0 },
    drawing: false,
    drift: 0,
    low: 0,
    shake: 0,
    hop: 0,
    rise: 0,
    high: false,
    asked: 0,
    hit: { r: 0, p: 0, y: 0, vr: 0, vp: 0, vy: 0 },

    knock(r: number, p: number, y: number): void {
      self.hit.vr += r;
      self.hit.vp += p;
      self.hit.vy += y;
    },
    settle(dt: number): void {
      const h = self.hit;
      const n = Math.max(1, Math.ceil(dt / 0.008));
      const e = dt / n;
      for (const _ of indices(0, n)) {
        h.vr += (-95 * h.r - 9 * h.vr) * e;
        h.vp += (-95 * h.p - 9 * h.vp) * e;
        h.vy += (-95 * h.y - 9 * h.vy) * e;
        h.r += h.vr * e;
        h.p += h.vp * e;
        h.y += h.vy * e;
      }
    },

    want(dt: number): { f: number; s: number } {
      const a = (held.f ? 1 : 0) - (held.b ? 1 : 0);
      const s = (held.r ? 1 : 0) - (held.l ? 1 : 0);
      const top = (held.run && a > 0 ? 4.4 : 2.35) * self.speed;
      const k = 1 - Math.exp(-self.grip * dt);
      const n = a && s ? 0.75 : 1;
      self.vf += (a * top * n - self.vf) * k;
      self.vs += (s * 1.9 * self.speed * n - self.vs) * k;
      return { f: self.vf * dt, s: self.vs * dt };
    },

    walked(d: number, dt: number): -1 | 0 | 1 {
      const before = self.phase;
      const fast = dt > 0 ? Math.min(1, d / dt / 2) : 0;
      self.phase += d / (held.run ? 1.5 : 1.12);
      self.bob += (fast * 0.032 - self.bob) * (1 - Math.exp(-6 * dt));
      return Math.floor(self.phase) === Math.floor(before)
        ? 0
        : Math.floor(self.phase) % 2
          ? 1
          : -1;
    },
    camera(cam: THREE.PerspectiveCamera, eye = EYE): void {
      const c = Math.cos(self.phase * Math.PI * 2);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(self.basis);
      const side = new THREE.Vector3(1, 0, 0).applyQuaternion(self.basis);
      cam.position
        .copy(self.pos)
        .addScaledVector(
          up,
          eye * (1 - 0.8 * self.low) +
            self.hop +
            self.shake * 0.05 * (Math.sin(self.drift * 31) + Math.sin(self.drift * 47.3 + 1)) -
            c * self.bob * (1 - self.float) +
            self.float * 0.035 * Math.sin(self.drift * 0.9),
        )
        .addScaledVector(
          side,
          self.shake * 0.05 * (Math.sin(self.drift * 37.7 + 2) + Math.sin(self.drift * 53.1)) +
            Math.sin(self.phase * Math.PI) * self.bob * 0.7 * (1 - self.float) +
            self.float * 0.05 * Math.sin(self.drift * 0.6),
        );
      cam.quaternion
        .copy(self.basis)
        .multiply(
          new THREE.Quaternion().setFromEuler(
            new THREE.Euler(
              self.pitch + self.hit.p + self.shake * 0.012 * Math.sin(self.drift * 41),
              -self.yaw + self.hit.y + self.float * 0.012 * Math.sin(self.drift * 0.5),
              self.sway +
                self.hit.r +
                self.shake * 0.016 * Math.sin(self.drift * 29 + 4) +
                self.float * 0.022 * Math.sin(self.drift * 0.7) -
                self.float * self.vs * 0.02,
              "YXZ",
            ),
          ),
        );
    },
  };
  const set = (e: KeyboardEvent, on: boolean): void => {
    if (e.code === "KeyE" && on && !e.repeat) self.tap = true;
    if (e.code === "Space") {
      e.preventDefault();
      if (on && !e.repeat) self.asked = 0.14;
    }
    const k = KEYS[e.code];
    if (!k) return;
    e.preventDefault();
    held[k] = on;
  };
  addEventListener("keydown", (e) => set(e, true));
  addEventListener("keyup", (e) => set(e, false));
  addEventListener("blur", () => {
    for (const k of ["f", "b", "l", "r", "run"] as const) held[k] = false;
    self.hold = false;
  });
  addEventListener("mousedown", () => {
    if (document.pointerLockElement) {
      self.hold = true;
      self.tap = true;
    }
  });
  addEventListener("mouseup", () => {
    self.hold = false;
  });
  addEventListener("mousemove", (e) => {
    if (document.pointerLockElement === null || Math.abs(e.movementX) > 400) return;
    self.yaw += e.movementX * 0.0022;
    self.pitch = Math.max(-1.35, Math.min(1.35, self.pitch - e.movementY * 0.0022));
  });
  return self;
}

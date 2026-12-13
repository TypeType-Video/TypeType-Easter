export const WALK = {
  walkSpeed: 2.3,
  runSpeed: 5.2,
  strafeSpeed: 1.6,
  acceleration: 7,
  walkStride: 1.15,
  runStride: 1.5,
  mouseSensitivity: 0.0022,
  maxPitch: 1.25,
  eye: 1.65,
} as const;

export type WalkInput = {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  run: boolean;
  jump: boolean;
};
const WALK_KEYS = [
  "forward",
  "back",
  "left",
  "right",
  "run",
  "jump",
] as const satisfies readonly (keyof WalkInput)[];

export type Walker = { x: number; z: number; speed: number; moved: number; stridePhase: number };
export type Step = { running: boolean; foot: -1 | 1 };

const KEYS: Record<string, keyof WalkInput> = {
  KeyW: "forward",
  ArrowUp: "forward",
  KeyZ: "forward",
  KeyS: "back",
  ArrowDown: "back",
  KeyA: "left",
  ArrowLeft: "left",
  KeyQ: "left",
  KeyD: "right",
  ArrowRight: "right",
  ShiftLeft: "run",
  ShiftRight: "run",
  Space: "jump",
};

export function walkInput(): WalkInput {
  const input: WalkInput = {
    forward: false,
    back: false,
    left: false,
    right: false,
    run: false,
    jump: false,
  };
  const set = (event: KeyboardEvent, pressed: boolean): void => {
    const key = KEYS[event.code];
    if (!key) return;
    event.preventDefault();
    input[key] = pressed;
  };
  addEventListener("keydown", (event) => set(event, true));
  addEventListener("keyup", (event) => set(event, false));
  addEventListener("blur", () => {
    for (const key of WALK_KEYS) input[key] = false;
  });
  return input;
}

export function createWalker(): Walker {
  return { x: 0, z: 0, speed: 0, moved: 0, stridePhase: 0 };
}

export function stepWalker(
  walker: Walker,
  input: WalkInput,
  yaw: number,
  dt: number,
  canRun = true,
): boolean {
  const axis = (input.forward ? 1 : 0) - (input.back ? 1 : 0);
  const side = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const running = canRun && input.run && axis > 0;
  const target = axis * (running ? WALK.runSpeed : WALK.walkSpeed);
  walker.speed += (target - walker.speed) * (1 - Math.exp(-WALK.acceleration * dt));
  const forward = walker.speed * dt;
  const strafe = side * WALK.strafeSpeed * dt;
  const dx = Math.sin(yaw) * forward + Math.cos(yaw) * strafe;
  const dz = -Math.cos(yaw) * forward + Math.sin(yaw) * strafe;
  walker.x += dx;
  walker.z += dz;
  return running;
}

export function stride(
  walker: Walker,
  distance: number,
  dt: number,
  running: boolean,
  length = 1,
): Step | null {
  walker.moved = dt > 0 ? distance / dt : 0;
  const before = walker.stridePhase;
  walker.stridePhase += distance / ((running ? WALK.runStride : WALK.walkStride) * length);
  if (Math.floor(walker.stridePhase) === Math.floor(before)) return null;
  return { running, foot: Math.floor(walker.stridePhase) % 2 ? 1 : -1 };
}

import RAPIER from "@dimforge/rapier3d-compat";

const engine: { started: Promise<void> | null } = { started: null };

export function startPhysics(): Promise<void> {
  engine.started ??= RAPIER.init();
  return engine.started;
}

import { rushed } from "./slices";

const gate: { open: boolean; drawing: Promise<void>[] } = { open: true, drawing: [] };

export function buildFirst(): void {
  gate.open = false;
}

export function held(): boolean {
  return rushed() && !gate.open;
}

export function later(work: () => Promise<void>): Promise<void> {
  const drawing = work();
  if (!held()) return drawing;
  gate.drawing.push(drawing);
  return Promise.resolve();
}

export async function allDrawn(): Promise<void> {
  gate.open = true;
  while (gate.drawing.length > 0) await Promise.all(gate.drawing.splice(0));
}

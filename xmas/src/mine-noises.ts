type Noises = {
  readonly context: AudioContext;
  readonly state: { readonly depth: number; readonly tight: number };
  readonly near: AudioNode;
  readonly far: AudioNode;
  once(
    name: "creak" | "rocks",
    amount: number,
    delay: number,
    pan: number,
    muffled: boolean,
    into: AudioNode,
  ): void;
  level(name: "pick", value: number, time: number): void;
};

export function mineNoises({ context, state, once, level, near: world, far }: Noises): void {
  const creak = (): void => {
    if (context.state === "closed") return;
    window.setTimeout(creak, (6000 + Math.random() * 14000) * (1 - 0.5 * state.tight));
    if (state.depth < 0.55) return;
    const pan = Math.random() * 1.6 - 0.8;
    once("creak", 0.35 + 0.35 * state.tight, 0, pan, false, world);
    if (Math.random() < 0.55)
      once(
        "rocks",
        0.22 + 0.25 * state.tight,
        0.5 + Math.random() * 0.6,
        pan * 0.7,
        false,
        Math.random() < 0.5 ? far : world,
      );
  };
  window.setTimeout(creak, 8000);

  const work = (): void => {
    if (context.state === "closed") return;
    const busy = state.depth > 0.5 && Math.random() < 0.7;
    level("pick", busy ? 0.32 * state.depth : 0, busy ? 1.2 : 2.5);
    window.setTimeout(work, 4000 + Math.random() * 9000);
  };
  window.setTimeout(work, 5000);
}

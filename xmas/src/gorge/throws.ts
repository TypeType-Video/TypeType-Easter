import { things } from "./score";
import { SIGHT, type Thing } from "./thing";

export const armOf = new Map<number, number>();

export function tossed(o: Thing): number {
  return o.fire - SIGHT;
}

function dealOut(): Thing[][] {
  const dealt: Thing[][] = [[], [], []];
  const turn = { arm: 0 };
  const seen = new Map<string, number>();
  const thrown = things
    .filter((o) => o.kind === "shell")
    .sort((a, b) => a.fire - b.fire || a.id - b.id);
  for (const o of thrown) {
    const key = `${o.who}/${o.fire.toFixed(4)}`;
    const known = seen.get(key);
    if (known !== undefined) {
      armOf.set(o.id, known);
      continue;
    }
    const arm = o.who ? 2 : o.arm >= 0 ? o.arm : turn.arm;
    if (!o.who) turn.arm = 1 - arm;
    seen.set(key, arm);
    armOf.set(o.id, arm);
    dealt[arm]?.push(o);
  }
  return dealt;
}

export const throwsBy: readonly (readonly Thing[])[] = dealOut();

const groups = new Map<number, readonly Thing[]>();

export function sameThrow(o: Thing): readonly Thing[] {
  const known = groups.get(o.id);
  if (known) return known;
  const found = things.filter(
    (other) => other.kind === "shell" && !other.who && other.fire === o.fire && other !== o,
  );
  groups.set(o.id, found.slice(0, 2));
  return found.slice(0, 2);
}

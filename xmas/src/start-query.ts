import type { Look } from "./portal";
import type { Walker } from "./walk";

export function startFromQuery(
  query: URLSearchParams,
  walker: Walker,
  look: Look,
  enter: HTMLElement,
): void {
  if (!query.has("x")) return;
  walker.x = Number(query.get("x"));
  walker.z = Number(query.get("z") ?? 0);
  look.yaw = Number(query.get("yaw") ?? 0);
  look.pitch = Number(query.get("pitch") ?? 0.02);
  enter.classList.add("gone");
}

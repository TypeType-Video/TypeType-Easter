import type { PostureName } from "./human-postures";
import type { HumanStance } from "./human-stance";

const ENTER: Record<PostureName, number> = {
  stand: Number.POSITIVE_INFINITY,
  fours: 1.55,
  forearms: 0.82,
  ahead: 0.5,
  swim: 0,
};
const MARGIN = 0.08;
const NARROW = 0.62;
const WIDE = NARROW + 0.08;
const ORDER: readonly PostureName[] = ["stand", "fours", "forearms", "ahead"];

export function choosePosture(
  current: PostureName,
  tall: number,
  wide: number,
  { lying, gap }: Pick<HumanStance, "lying" | "gap">,
): PostureName {
  const height = Math.min(tall, gap?.height ?? tall);
  const width = Math.min(wide, gap?.width ?? wide);
  const state: { want: PostureName } = { want: "stand" };
  for (const name of ORDER) if (height < ENTER[name]) state.want = name;
  if (state.want !== "stand" && width < (current === "ahead" ? WIDE : NARROW)) state.want = "ahead";
  if (lying && state.want === "stand") state.want = "forearms";
  if (current === "swim") return state.want;
  const now = ORDER.indexOf(current);
  const next = ORDER.indexOf(state.want);
  if (next < now) {
    const room = ENTER[ORDER[next + 1] ?? "stand"];
    if (height < room + MARGIN) return current;
  }
  return state.want;
}

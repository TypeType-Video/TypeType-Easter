import type { Frame, Frames } from "./human-kinematics";
import type { Drive } from "./human-ragdoll";

export type CoreDrives = (standing: boolean, extra: readonly Drive[]) => readonly Drive[];

function coreOf(goal: Frames, fallback: Frame, standing: number): readonly Drive[] {
  const to = (part: "pelvis" | "chest" | "head"): Frame => goal.get(part) ?? fallback;
  return [
    {
      part: "pelvis",
      to: to("pelvis"),
      hz: 3,
      force: 4000,
      torque: 900,
      carry: 34 * standing + 4,
      load: 36,
      spin: 6,
    },
    {
      part: "chest",
      to: to("chest"),
      hz: 3,
      force: 3000,
      torque: 600,
      carry: 28 * standing + 6,
      load: 24,
      spin: 3,
    },
    { part: "head", to: to("head"), hz: 4, force: 400, torque: 50, carry: 5 },
  ];
}

export function createCoreDrives(goal: Frames, fallback: Frame): CoreDrives {
  const upright = coreOf(goal, fallback, 1);
  const low = coreOf(goal, fallback, 0);
  const list: Drive[] = [];
  return (standing, extra) => {
    list.length = 0;
    list.push(...(standing ? upright : low), ...extra);
    return list;
  };
}

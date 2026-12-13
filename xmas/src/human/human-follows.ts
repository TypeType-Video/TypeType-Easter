import type { SegmentName } from "./human-segments";

export type Follow = {
  readonly bone: string;
  readonly from: SegmentName;
  readonly to: SegmentName;
  readonly t: number;
  readonly twist: boolean;
};

function side(s: "L" | "R"): Follow[] {
  return [
    { bone: `clavicle${s}`, from: `girdle${s}`, to: `girdle${s}`, t: 1, twist: false },
    { bone: `shoulder01${s}`, from: `girdle${s}`, to: `girdle${s}`, t: 1, twist: false },
    { bone: `upperarm01${s}`, from: `girdle${s}`, to: `arm${s}`, t: 0.5, twist: true },
    { bone: `upperarm02${s}`, from: `arm${s}`, to: `arm${s}`, t: 1, twist: false },
    { bone: `lowerarm01${s}`, from: `arm${s}`, to: `fore${s}`, t: 0.25, twist: true },
    { bone: `lowerarm02${s}`, from: `arm${s}`, to: `fore${s}`, t: 0.75, twist: true },
    { bone: `wrist${s}`, from: `hand${s}`, to: `hand${s}`, t: 1, twist: false },
    { bone: `upperleg01${s}`, from: `thigh${s}`, to: `thigh${s}`, t: 1, twist: false },
    { bone: `upperleg02${s}`, from: `thigh${s}`, to: `thigh${s}`, t: 1, twist: false },
    { bone: `lowerleg01${s}`, from: `thigh${s}`, to: `shin${s}`, t: 0.3, twist: true },
    { bone: `lowerleg02${s}`, from: `shin${s}`, to: `shin${s}`, t: 1, twist: false },
    { bone: `foot${s}`, from: `foot${s}`, to: `foot${s}`, t: 1, twist: false },
  ];
}

export const FOLLOWS: readonly Follow[] = [
  { bone: "root", from: "pelvis", to: "pelvis", t: 1, twist: false },
  { bone: "spine05", from: "pelvis", to: "abdomen", t: 0.5, twist: false },
  { bone: "spine04", from: "abdomen", to: "abdomen", t: 1, twist: false },
  { bone: "spine03", from: "abdomen", to: "chest", t: 0.5, twist: false },
  { bone: "spine02", from: "abdomen", to: "chest", t: 0.8, twist: false },
  { bone: "spine01", from: "chest", to: "chest", t: 1, twist: false },
  { bone: "neck01", from: "chest", to: "head", t: 0.3, twist: false },
  { bone: "neck02", from: "chest", to: "head", t: 0.55, twist: false },
  { bone: "neck03", from: "chest", to: "head", t: 0.8, twist: false },
  { bone: "head", from: "head", to: "head", t: 1, twist: false },
  ...side("L"),
  ...side("R"),
];

export const FINGERS: readonly {
  readonly bone: string;
  readonly side: "L" | "R";
  readonly joint: number;
}[] = (["L", "R"] as const).flatMap((side) =>
  [2, 3, 4, 5].flatMap((n) =>
    [1, 2, 3].map((joint) => ({ bone: `finger${n}-${joint}${side}`, side, joint })),
  ),
);

import type { JointAngles } from "./human-joints";

export type SegmentName =
  | "pelvis"
  | "abdomen"
  | "chest"
  | "head"
  | "girdleL"
  | "girdleR"
  | "armL"
  | "armR"
  | "foreL"
  | "foreR"
  | "handL"
  | "handR"
  | "thighL"
  | "thighR"
  | "shinL"
  | "shinR"
  | "footL"
  | "footR";

export type Segment = {
  readonly name: SegmentName;
  readonly parent: SegmentName | null;
  readonly start: string;
  readonly end: string;
  readonly owns: readonly string[];
  readonly mass: number;
  readonly side: number;
};

export const BODY_MASS = 72;

function limb(side: "L" | "R"): Segment[] {
  const s = side === "L" ? 1 : -1;
  return [
    {
      name: `girdle${side}`,
      parent: "chest",
      start: `clavicle${side}`,
      end: `upperarm01${side}`,
      owns: [`clavicle${side}`, `shoulder01${side}`],
      mass: 0.02,
      side: s,
    },
    {
      name: `arm${side}`,
      parent: `girdle${side}`,
      start: `upperarm01${side}`,
      end: `lowerarm01${side}`,
      owns: [`upperarm01${side}`, `upperarm02${side}`],
      mass: 0.028,
      side: s,
    },
    {
      name: `fore${side}`,
      parent: `arm${side}`,
      start: `lowerarm01${side}`,
      end: `wrist${side}`,
      owns: [`lowerarm01${side}`, `lowerarm02${side}`],
      mass: 0.016,
      side: s,
    },
    {
      name: `hand${side}`,
      parent: `fore${side}`,
      start: `wrist${side}`,
      end: `finger3-3${side}`,
      owns: [`wrist${side}`],
      mass: 0.006,
      side: s,
    },
    {
      name: `thigh${side}`,
      parent: "pelvis",
      start: `upperleg01${side}`,
      end: `lowerleg01${side}`,
      owns: [`upperleg01${side}`, `upperleg02${side}`],
      mass: 0.1,
      side: s,
    },
    {
      name: `shin${side}`,
      parent: `thigh${side}`,
      start: `lowerleg01${side}`,
      end: `foot${side}`,
      owns: [`lowerleg01${side}`, `lowerleg02${side}`],
      mass: 0.0465,
      side: s,
    },
    {
      name: `foot${side}`,
      parent: `shin${side}`,
      start: `foot${side}`,
      end: `toe3-1${side}`,
      owns: [`foot${side}`],
      mass: 0.0145,
      side: s,
    },
  ];
}

export const SEGMENTS: readonly Segment[] = [
  {
    name: "pelvis",
    parent: null,
    start: "root",
    end: "spine05",
    owns: ["root", "pelvisL", "pelvisR"],
    mass: 0.142,
    side: 0,
  },
  {
    name: "abdomen",
    parent: "pelvis",
    start: "spine05",
    end: "spine03",
    owns: ["spine05", "spine04"],
    mass: 0.139,
    side: 0,
  },
  {
    name: "chest",
    parent: "abdomen",
    start: "spine03",
    end: "neck01",
    owns: ["spine03", "spine02", "spine01"],
    mass: 0.176,
    side: 0,
  },
  {
    name: "head",
    parent: "chest",
    start: "neck01",
    end: "head",
    owns: ["neck01", "neck02", "neck03", "head"],
    mass: 0.081,
    side: 0,
  },
  ...limb("L"),
  ...limb("R"),
];

export function clearAngles(out: JointAngles): JointAngles {
  for (const { name } of SEGMENTS) delete out[name];
  return out;
}

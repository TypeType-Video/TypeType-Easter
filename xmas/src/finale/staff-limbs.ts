export type Limb = {
  readonly name: string;
  readonly from: string;
  readonly to: string | null;
  readonly radius: number;
  readonly mass: number;
  readonly parent: string | null;
  readonly swing: number;
};

export const LIMBS: readonly Limb[] = [
  { name: "hips", from: "root", to: "spine03", radius: 0.14, mass: 14, parent: null, swing: 0 },
  {
    name: "chest",
    from: "spine03",
    to: "neck01",
    radius: 0.15,
    mass: 22,
    parent: "hips",
    swing: 0.6,
  },
  { name: "head", from: "neck02", to: null, radius: 0.11, mass: 6, parent: "chest", swing: 0.9 },
  ...(["L", "R"] as const).flatMap((s): Limb[] => [
    {
      name: `arm${s}`,
      from: `upperarm01.${s}`,
      to: `lowerarm01.${s}`,
      radius: 0.05,
      mass: 2.5,
      parent: "chest",
      swing: 1.9,
    },
    {
      name: `fore${s}`,
      from: `lowerarm01.${s}`,
      to: `wrist.${s}`,
      radius: 0.045,
      mass: 1.8,
      parent: `arm${s}`,
      swing: 1.5,
    },
    {
      name: `thigh${s}`,
      from: `upperleg01.${s}`,
      to: `lowerleg01.${s}`,
      radius: 0.075,
      mass: 8,
      parent: "hips",
      swing: 1.3,
    },
    {
      name: `shin${s}`,
      from: `lowerleg01.${s}`,
      to: `foot.${s}`,
      radius: 0.055,
      mass: 4.5,
      parent: `thigh${s}`,
      swing: 1.4,
    },
  ]),
];

export const AXES = [3, 4, 5] as const;

export const LIMP_BONES: readonly string[] = LIMBS.map((l) => l.from);

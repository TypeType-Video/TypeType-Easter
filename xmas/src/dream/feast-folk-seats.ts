export type Role = "toast" | "eat" | "laugh" | "spill";
export type Guest = {
  readonly side: -1 | 1;
  readonly z: number;
  readonly role: Role;
  readonly knit: string;
  readonly trim: string;
  readonly skin: string;
  readonly hair: string;
  readonly hat: "tall" | "crown" | "beanie" | "bun";
  readonly hatInk: string;
  readonly glasses?: boolean;
  readonly long?: boolean;
  readonly beat: number;
};

export const FAR = 47;
export const TABLE: readonly Guest[] = [
  {
    side: -1,
    z: -10,
    role: "toast",
    knit: "#2f9e6b",
    trim: "#e23a3a",
    skin: "#eaf4ff",
    hair: "#2b2730",
    hat: "tall",
    hatInk: "#7b48c4",
    beat: 0,
  },
  {
    side: 1,
    z: -10,
    role: "toast",
    knit: "#2f8f5b",
    trim: "#ffd35a",
    skin: "#8d5a3c",
    hair: "#2c1e1c",
    hat: "bun",
    hatInk: "#ffd35a",
    long: true,
    beat: 0,
  },
  {
    side: -1,
    z: -48,
    role: "eat",
    knit: "#3f74c9",
    trim: "#fff3df",
    skin: "#e8ab82",
    hair: "#b5522a",
    hat: "crown",
    hatInk: "#f7b32b",
    glasses: true,
    beat: 1.3,
  },
  {
    side: 1,
    z: -47,
    role: "laugh",
    knit: "#e08a2c",
    trim: "#7a2f4b",
    skin: "#f6cba6",
    hair: "#e8c25a",
    hat: "crown",
    hatInk: "#d8465a",
    long: true,
    beat: 4.1,
  },
  {
    side: -1,
    z: -79,
    role: "spill",
    knit: "#7a4bb5",
    trim: "#ffd35a",
    skin: "#c98a5e",
    hair: "#3a2620",
    hat: "beanie",
    hatInk: "#2f8f5b",
    long: true,
    beat: 0,
  },
  {
    side: 1,
    z: -86,
    role: "laugh",
    knit: "#b8405f",
    trim: "#fff3df",
    skin: "#f3c9a8",
    hair: "#d9d4cc",
    hat: "bun",
    hatInk: "#d32432",
    glasses: true,
    beat: 9.2,
  },
];

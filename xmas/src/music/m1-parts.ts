const WRITTEN = [
  2, 3, 4, 5, 14, 15, 16, 17, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 44, 45, 46, 47, 48, 49, 50,
  51, 60, 61, 62, 63, 64, 65, 66, 67, 76, 77, 78, 79, 80, 81, 86, 87,
] as const;
type Written = (typeof WRITTEN)[number];
const played = (bar: Written): number => WRITTEN.indexOf(bar);

export const PARTS = {
  choir: 0,
  bell: played(4),
  kick: played(14),
  bass: played(16),
  acid: played(26),
  silence: played(30),
  clap: played(32),
  sub: played(44),
  climb: played(48),
  semitone: played(60),
  roll: played(61),
  peak: played(64),
  collapse: played(76),
  stop: played(78),
  drop: played(80),
  end: WRITTEN.length,
} as const;

export function writtenAt(bar: number): number {
  return WRITTEN[Math.min(bar, WRITTEN.length - 1)] ?? 0;
}

const MEMORY = new Map([
  [480, 70],
  [486, 68],
  [488, 66],
  [496, 65],
  [502, 66],
  [504, 68],
]);

export function memoryAt(written: number, pos: number): number | null {
  return MEMORY.get(written * 16 + pos) ?? null;
}

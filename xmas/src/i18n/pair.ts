export type Pair = readonly [string, string];

export function two(first: string, second = ""): Pair {
  return [first, second];
}

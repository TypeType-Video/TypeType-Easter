const PATIENCE = 2;
const FAILED = { fall: 0, duel: 0 };

export function fail(trial: keyof typeof FAILED): void {
  FAILED[trial] += 1;
}

export function gentle(trial: keyof typeof FAILED): boolean {
  return FAILED[trial] >= PATIENCE;
}

import { forgetPlace, keepPlace, trialNamed } from "./place";

export function keepTrial(stage: string): void {
  const trial = trialNamed(stage);
  if (trial) keepPlace({ at: trial });
  else forgetPlace();
}

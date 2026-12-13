import { readStored, store, unstore } from "./core/storage";

const KEY = "noel.place";
const AT = ["room", "mine", "body", "race", "fight", "duel", "dream"] as const;
const TRIALS = ["race", "fight", "duel"] as const;
const ZONES = ["esophagus", "stomach", "intestine", "liver", "heart", "cortex"] as const;

export type Zone = (typeof ZONES)[number];
export type Trial = (typeof TRIALS)[number];
export type Place = {
  readonly at: (typeof AT)[number];
  readonly zone?: Zone;
  readonly seed?: number;
};

export function trialNamed(name: string | undefined): Trial | null {
  return TRIALS.find((trial) => trial === name) ?? null;
}

export function zoneNamed(name: string): Zone | undefined {
  return ZONES.find((zone) => zone === name);
}

function seedOf(value: unknown): number | undefined {
  const valid = typeof value === "number" && Number.isInteger(value) && value >= 0;
  return valid && value < 2 ** 32 ? value : undefined;
}

function parse(raw: string | null): Place | null {
  if (raw === null) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== "object" || data === null || !("at" in data)) return null;
    const at = AT.find((name) => name === data.at);
    if (!at) return null;
    const zone = "zone" in data && typeof data.zone === "string" ? zoneNamed(data.zone) : undefined;
    return { at, zone, seed: "seed" in data ? seedOf(data.seed) : undefined };
  } catch {
    return null;
  }
}

export function readPlace(): Place | null {
  return parse(readStored("session", KEY));
}

export function keepPlace(found: Place): void {
  store("session", KEY, JSON.stringify(found));
}

export function forgetPlace(): void {
  unstore("session", KEY);
}

function takePlace(): Place | null {
  const found = readPlace();
  if (found && !trialNamed(found.at)) forgetPlace();
  return found;
}

export const place = takePlace();

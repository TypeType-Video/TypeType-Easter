import { readStored, store, unstore } from "./core/storage";

const KEY = "noel.trial";
const TRIALS = ["race", "fight", "duel"] as const;
const ROUTES = ["finale", "fin", "ending", "labo", "body", "retour", "x"];

function rewrite(query: URLSearchParams): void {
  history.replaceState(
    null,
    "",
    `${location.pathname}?${query.toString().replace(/=(&|$)/g, "$1")}`,
  );
}

export function keepTrial(stage: string): void {
  if (!TRIALS.some((trial) => trial === stage)) {
    unstore("session", KEY);
    return;
  }
  store("session", KEY, stage);
  const query = new URLSearchParams(location.search);
  if (query.get("finale") === stage || !query.has("finale")) return;
  query.set("finale", stage);
  rewrite(query);
}

export function forgetTrial(): void {
  unstore("session", KEY);
}

export function resumeTrial(): void {
  const saved = readStored("session", KEY);
  const trial = TRIALS.find((known) => known === saved);
  const query = new URLSearchParams(location.search);
  if (!trial || ROUTES.some((route) => query.has(route))) return;
  query.set("finale", trial);
  history.replaceState(
    null,
    "",
    `${location.pathname}?${query.toString().replace(/=(&|$)/g, "$1")}`,
  );
}

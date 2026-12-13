import type { Random } from "./core/random";
import { allDrawn, buildFirst } from "./core/rush";
import { roomSounds } from "./downloads";
import { readyPlayer } from "./earth-player";
import type { EarthRun } from "./earth-run";
import type { Path } from "./path";
import { prefetchDream } from "./prefetch";
import type { Room } from "./room";

const ZONES = ["esophagus", "stomach", "intestine", "liver", "heart", "cortex"] as const;
const FINALES = ["finale", "fin", "chute", "ending"];
const BURIED = ["buried", "door", "x"];

export type Start = {
  readonly at: "room" | "mine" | "body" | "ending";
  readonly zone: (typeof ZONES)[number];
};

export function startOf(query: URLSearchParams): Start {
  const zone = ZONES.find((name) => name === query.get("body"));
  if (zone) return { at: "body", zone };
  if (FINALES.some((name) => query.has(name))) return { at: "ending", zone: "esophagus" };
  return { at: BURIED.some((name) => query.has(name)) ? "mine" : "room", zone: "esophagus" };
}

export type Journey = {
  readonly run: EarthRun;
  readonly room: Room;
  readonly path: Path;
  readonly random: Random;
  readonly seed: number;
  readonly start: Start;
  built(part: number): void;
  open(): void;
};

async function onEarth({ run, room, path, random, seed, built }: Journey) {
  const mine = import("./earth-mine");
  mine.catch(() => undefined);
  const [sounds] = await Promise.all([roomSounds(), readyPlayer(run, room, built)]);
  Object.assign(run.live, sounds);
  performance.mark("noel:room");
  const { readyMine } = await mine;
  await readyMine(run, path, random, seed);
  performance.mark("noel:mine");
}

async function inBody({ run, seed, start, built }: Journey): Promise<void> {
  const { createBody } = await import("./body");
  run.live.body = await createBody(run.renderer, seed, start.zone, built);
  performance.mark("noel:body");
  if (start.at === "body") run.game.stage = "body";
}

async function toTheEnd({ run, built }: Journey): Promise<void> {
  const { createEnding } = await import("./ending/ending");
  run.live.ending = await createEnding(run.renderer, built);
  performance.mark("noel:ending");
}

export async function travel(journey: Journey): Promise<void> {
  const { run, start, open } = journey;
  buildFirst();
  const earthly = start.at === "room" || start.at === "mine";
  await Promise.all([
    toTheEnd(journey),
    earthly ? onEarth(journey) : null,
    start.at === "ending" ? null : inBody(journey),
  ]);
  await allDrawn();
  performance.mark("noel:drawn");
  run.live.site?.door.unlock();
  open();
  await prefetchDream();
  performance.mark("noel:dream");
}

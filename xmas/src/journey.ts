import type { Random } from "./core/random";
import { allDrawn, buildFirst } from "./core/rush";
import { roomSounds } from "./downloads";
import { readyPlayer } from "./earth-player";
import type { EarthRun } from "./earth-run";
import type { Path } from "./path";
import { type Place, type Trial, trialNamed, type Zone } from "./place";
import { prefetchDream } from "./prefetch";
import type { Room } from "./room";

export type Start = {
  readonly at: "room" | "mine" | "body" | "ending";
  readonly zone: Zone;
  readonly trial: Trial | null;
};

export function startOf(found: Place | null): Start {
  const zone = found?.zone ?? "esophagus";
  const trial = trialNamed(found?.at);
  if (trial) return { at: "ending", zone, trial };
  if (found?.at === "body") return { at: "body", zone, trial };
  return { at: found?.at === "mine" ? "mine" : "room", zone, trial };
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
  const { readyMine } = await mine;
  await readyMine(run, path, random, seed);
}

async function inBody({ run, seed, start, built }: Journey): Promise<void> {
  const { createBody } = await import("./body");
  run.live.body = await createBody(run.renderer, seed, start.zone, built);
  if (start.at === "body") run.game.stage = "body";
}

async function toTheEnd({ run, start, built }: Journey): Promise<void> {
  const { createEnding } = await import("./ending/ending");
  run.live.ending = await createEnding(run.renderer, built, start.trial);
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
  run.live.site?.door.unlock();
  open();
  await prefetchDream();
}

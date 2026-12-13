import { t } from "../i18n";
import { SPEED } from "./words";

export type Times = {
  readonly near: number;
  readonly crack: number;
  readonly burst: number;
  readonly hang: number;
  readonly pull: number;
  readonly whole: number;
  readonly end: number;
};

export const FIRST: Times = {
  near: 0.9,
  crack: 1.5,
  burst: 3,
  hang: 4.6,
  pull: 7,
  whole: 7.9,
  end: 8.8,
};
const AGAIN: Times = {
  near: 0.4,
  crack: 0.7,
  burst: 1.6,
  hang: 2.6,
  pull: 2.9,
  whole: 3.5,
  end: 4.1,
};

const ASKED = 3;
export const COMES = 2.3;
export const TALKS = COMES + 0.9;
const SAID = TALKS + t.help.join("").length / SPEED;
export const HELP: Times = {
  near: 0.4,
  crack: 0.7,
  burst: 1.6,
  hang: 2.6,
  pull: SAID - 0.4,
  whole: SAID + 0.2,
  end: SAID + 1,
};

export function timesOf(deaths: number): Times {
  if (deaths % ASKED === 0) return HELP;
  return deaths > 1 ? AGAIN : FIRST;
}

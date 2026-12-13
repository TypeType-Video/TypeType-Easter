import type { Messages } from "./fr";
import { two } from "./pair";

const SUFFIXES = ["th", "st", "nd", "rd"];

function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return `${n}${teen ? "th" : (SUFFIXES[n % 10] ?? "th")}`;
}

export const en: Messages = {
  keys: "WASD",
  pace: 1,
  size: (px) => px,
  loading: "Loading",
  go: "Click to enter",
  warnWho: "Before you enter",
  warnIntro:
    "This is an experience: a journey through a body, sometimes raw, never meant to scare you.",
  warnBody:
    "It deals with death and the body, with organic gore, very narrow spaces and sudden sounds.",
  warnHealth:
    "Epilepsy: flashes and flickering lights can trigger a seizure in people who are photosensitive. Trypophobia: some walls are riddled with small holes.",
  pause: "Pause",
  resume: "Resume",
  volume: "Master volume",
  restartZone: "Restart the area",
  leave: "Back to TypeType",
  credits: "Credits",
  restartAll: "Start over",
  you: "You",
  anesthetist: "Anesthetist",
  surgeon: "Surgeon",
  duelYou: "YOU",
  duelStrike: "STRIKE",
  duelSpace: "Space, in the middle",
  duelMove: "Arrows or WASD",
  gravityFlips: "Gravity flips!",
  jumpPlatforms: "Jump on the platforms",
  jumpHold: "Up: jump, keep holding",
  hello: two("i'm back!"),
  farewell: two("next time,", "i'll really try."),
  touched: two("i did that on purpose."),
  missed: two("missed."),
  pillRefuses: "The pill refuses.",
  awake: two("ah. you're awake.", "i didn't plan this."),
  heart: two("that's your heart?", "what a racket."),
  hand: two("give me your hand.", "any one will do."),
  bottom: two("right. see you", "all the way down."),
  dodge: "Dodge!",
  or: "or",
  watchShape: "Read its shape before it goes",
  life: (percent) => `Life: ${percent}%`,
  fightFoot: "Arrows or WASD: move, jump, crouch · J: punch · K: kick (down + K: sweep) · L: pill",
  roundOf: (round, total) => `Round ${round} of ${total}`,
  roundCall: (round) => `round ${round}`,
  fight: "fight!",
  knockedOut: "k.o.",
  knockedOutBang: "k.o.!",
  fighterYou: "you",
  fighterChief: "chief surgeon",
  raceGo: "Go!",
  rocket: "Rocket",
  ordinal,
  finished: (n) => `${ordinal(n)}!`,
  raceFoot:
    "Arrows or WASD: steer and speed up · Space: rocket (blue bottles refill it) · Ram the others to knock them away",
};

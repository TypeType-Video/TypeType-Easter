import { playDuel, playEnd, playHeart, playLamp, playLight, playPincers, playThroat } from "./acts";
import { createFigures } from "./figures";
import { createSheet } from "./thing";

const sheet = createSheet();
const figures = createFigures(sheet);
playLight(figures);
playLamp(figures);
playThroat(sheet);
playDuel(figures);
playHeart(sheet);
playPincers(sheet, figures);
playEnd(figures);
sheet.things.sort((a, b) => a.pass - b.pass);
sheet.things.forEach((thing, i) => {
  thing.id = i;
});

export const things = sheet.things;
export const shots = sheet.shots.sort((a, b) => a.t - b.t);

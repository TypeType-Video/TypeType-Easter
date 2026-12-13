import { t } from "../i18n";
import { fitText } from "./fit-text";
import { atlas } from "./race-atlas";

const POSTER_INK = [
  "#2f7fb8",
  "#c8202c",
  "#2f8f5a",
  "#b8201a",
  "#e08a10",
  "#5a4fb0",
  "#333333",
  "#1d3f73",
];

export const POSTERS = atlas(4, 2, 256, 360, (g, i, w, h) => {
  const ink = POSTER_INK[i] ?? "#333";
  g.fillStyle = "#fbfaf4";
  g.fillRect(0, 0, w, h);
  g.fillStyle = ink;
  g.fillRect(0, 0, w, 70);
  g.globalAlpha = 0.85;
  g.beginPath();
  g.arc(w / 2, 175, 62, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
  g.fillStyle = "#fbfaf4";
  g.fillRect(w / 2 - 12, 140, 24, 70);
  g.fillRect(w / 2 - 35, 163, 70, 24);
  g.fillStyle = ink;
  g.textAlign = "center";
  const [a, b] = t.posters[i] ?? ["", ""];
  fitText(g, a, w / 2, 280, { weight: "bold", px: 30, max: w - 24 });
  fitText(g, b, w / 2, 314, { weight: 400, px: 22, max: w - 24 });
  g.fillStyle = "#fbfaf4";
  fitText(g, t.hospital, w / 2, 44, { weight: "bold", px: 22, max: w - 24 });
});

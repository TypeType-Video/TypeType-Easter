import { atlas } from "./race-atlas";

const POSTER_TEXT = [
  ["Lavez-vous", "les mains"],
  ["Silence", "Hôpital"],
  ["Vaccination", "grippe"],
  ["Don du sang", "jeudi 14 h"],
  ["Ne pas courir", "dans les couloirs"],
  ["Port du masque", "obligatoire"],
  ["Tabac", "interdit"],
  ["Réunion", "du personnel"],
];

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
  g.font = "bold 30px sans-serif";
  g.textAlign = "center";
  const [a, b] = POSTER_TEXT[i] ?? ["", ""];
  g.fillText(a ?? "", w / 2, 280);
  g.font = "22px sans-serif";
  g.fillText(b ?? "", w / 2, 314);
  g.fillStyle = "#fbfaf4";
  g.font = "bold 22px sans-serif";
  g.fillText("CHU", w / 2, 44);
});

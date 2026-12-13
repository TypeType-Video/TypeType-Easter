import { two } from "./pair";

const ordinal = (n: number): string => (n === 1 ? "1er" : `${n}e`);

export const fr = {
  keys: "ZQSD",
  pace: 1,
  size: (px: number): number => px,
  loading: "Chargement",
  go: "Cliquer pour entrer",
  warnWho: "Avant d'entrer",
  warnIntro: "C'est une expérience : un voyage dans un corps, parfois cru, jamais pour faire peur.",
  warnBody:
    "Il parle de la mort et du corps, avec du gore organique, des espaces très étroits et des sons soudains.",
  warnHealth:
    "Épilepsie : des flashs et des lumières qui clignotent peuvent provoquer une crise chez les personnes photosensibles. Trypophobie : certaines parois sont criblées de petits trous.",
  pause: "Pause",
  resume: "Reprendre",
  volume: "Volume général",
  restartZone: "Recommencer la zone",
  leave: "Retour à TypeType",
  credits: "Crédits",
  restartAll: "Tout recommencer",
  you: "Toi",
  anesthetist: "Anesthésiste",
  surgeon: "Chirurgien",
  duelYou: "TOI",
  duelStrike: "FRAPPER",
  duelSpace: "Espace, au milieu",
  duelMove: "Flèches ou ZQSD",
  gravityFlips: "La gravité s'inverse !",
  jumpPlatforms: "Saute sur les plateaux",
  jumpHold: "Haut : sauter, garde appuyé",
  hello: two("de retour !"),
  farewell: two("la prochaine fois,", "j'essaie pour de vrai."),
  touched: two("j'ai fait exprès."),
  missed: two("raté."),
  pillRefuses: "La pilule refuse.",
  awake: two("ah. t'es réveillé.", "c'était pas prévu, ça."),
  heart: two("c'est ton cœur, ça ?", "il fait un boucan."),
  hand: two("donne-moi la main.", "n'importe laquelle."),
  bottom: two("bon. on se revoit", "tout en bas."),
  dodge: "Esquive !",
  or: "ou",
  watchShape: "Regarde la forme avant qu’elle parte",
  life: (percent: number): string => `Vie : ${percent} %`,
  fightFoot:
    "Flèches ou ZQSD : bouger, sauter, s'accroupir · J : poing · K : pied (bas + K : balayage) · L : pilule",
  roundOf: (round: number, total: number): string => `Manche ${round} sur ${total}`,
  roundCall: (round: number): string => `manche ${round}`,
  fight: "combat !",
  knockedOut: "k.o.",
  knockedOutBang: "k.o. !",
  fighterYou: "toi",
  fighterChief: "chef de service",
  raceGo: "Partez !",
  rocket: "Fusée",
  ordinal,
  finished: (n: number): string => `${ordinal(n)} !`,
  raceFoot:
    "Flèches ou ZQSD : diriger et accélérer · Espace : fusée (les bouteilles bleues la rechargent) · Fonce dans les autres pour les bousculer",
};

export type Messages = typeof fr;

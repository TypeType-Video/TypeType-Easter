import { de } from "./de";
import { en } from "./en";
import { fr, type Messages } from "./fr";
import type { Locale } from "./locale";
import { zh } from "./zh";

export const TABLE: Readonly<Record<Locale, Messages>> = { en, fr, de, zh };

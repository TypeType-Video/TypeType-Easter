import { readStored, store } from "../core/storage";
import { type Locale, pickLocale } from "./locale";

const KEY = "noel-lang";
const given = new URLSearchParams(location.search).get("lang");

if (given !== null) store("session", KEY, given);

export const locale: Locale = pickLocale(given ?? readStored("session", KEY), navigator.languages);

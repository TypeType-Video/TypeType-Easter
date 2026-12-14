import { translations } from "./translations";

type Key = keyof typeof translations.en;
type Message = (values?: Record<string, string>) => string;

const LOCALES = ["de", "en", "fr", "id", "ja", "ru", "zh"] as const;
const inPage = typeof document !== "undefined";
const asked = inPage ? new URLSearchParams(location.search).get("lang") : "en";

function pick(): keyof typeof translations {
  for (const tag of asked ? [asked] : navigator.languages) {
    const primary = tag.toLowerCase().split(/[-_]/)[0];
    for (const locale of LOCALES) if (locale === primary) return locale;
  }
  return "en";
}

const locale = pick();
if (inPage) document.documentElement.lang = locale === "zh" ? "zh-Hans" : locale;

function message(key: Key): Message {
  const text = translations[locale][key];
  return (values = {}) => text.replace(/\{(\w+)\}/g, (hole, name: string) => values[name] ?? hole);
}

export const m = {
  ui_do_you_know_how_much_time_i_spent_building_all_of_this: message(
    "ui_do_you_know_how_much_time_i_spent_building_all_of_this",
  ),
  ui_fine: message("ui_fine"),
  ui_go_and_relax: message("ui_go_and_relax"),
  ui_go_back_to: message("ui_go_back_to"),
  ui_mute_zen_music: message("ui_mute_zen_music"),
  ui_play_zen_music: message("ui_play_zen_music"),
  ui_you_want_to_hide_everything: message("ui_you_want_to_hide_everything"),
} satisfies Record<Key, Message>;
